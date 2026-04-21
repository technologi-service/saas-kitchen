# Documentación Persistente: Flujo de Creación (Cocinas y Productos)

## 1. Verificación de Base de Datos y RPCs

Se ha comprobado exitosamente la existencia y funcionamiento de los RPC definidos en la base de datos (según de `006_rpc_product_recipes.sql`):

### Lista de RPCs utilizados
- **`fn_would_create_cycle`**:
  - **Uso**: Detección recursiva de ciclos en el grafo de recetas (evita que un sub-producto dependa de su padre en un loop infinito).
  - **Parámetros**: 
    - `p_parent_product_id` (uuid): El ID del producto principal.
    - `p_proposed_sub_ids` (uuid[]): Los IDs de los sub-productos propuestos.
  - **Retorno**: `boolean` (True si crearía un ciclo).

- **`rpc_sync_product_recipes`**:
  - **Uso**: Sincronización atómica (eliminar y recrear) de recetas asociadas a un producto. Utilizado activamente en el Server Action `createProduct` de `actions.ts`.
  - **Parámetros**:
    - `p_parent_product_id` (uuid): El ID del producto padre al cual se le asocian las recetas.
    - `p_recipes` (jsonb): Un array de objetos con el formato `{ "ingredient_id": uuid|null, "sub_product_id": uuid|null, "quantity": numeric }`.
  - **Reglas**: Levanta una excepción con código 'P0001' si se detecta un ciclo, la cual se captura en la UI como *Referencia circular detectada*.


## 2. Estado de las Políticas RLS Verificadas

Se ha constatado el funcionamiento correcto y restrictivo de RLS gracias a la mitigación de escaneos (introducido en `005_rls_policy_optimization.sql` utilizando la subconsulta de un solo costo `(SELECT get_my_role())`).

- **Products**:
  - Insert permitida porque el payload Server Action respeta la directiva `kitchen_id = (SELECT get_my_kitchen_id())` verificada con el JWT.
  - El usuario `advancedinthefuture@gmail.com` asume rol `admin`, de modo que evalúa y pasa la política: `admin can manage products`.
- **Recipes**: 
  - La política exige y se cumple: `EXISTS (SELECT 1 FROM products p WHERE p.id = parent_product_id AND p.kitchen_id = (SELECT get_my_kitchen_id()))`.

> **Nota de Seguridad**: NO existieron bypass de RLS. Toda la autenticación ocurrió con el SDK de Supabase delegando la seguridad de lectura y escritura íntegramente a las políticas Row Level Security a través de Supabase y las `cookies`.


## 3. Diagrama de Flujo del Server Action (Creación de Producto y Storage)

Este es el comportamiento lógico verificado cuando se invoca `createProduct()` en `app/admin/menu/actions.ts`:

```mermaid
sequenceDiagram
    participant UI as Browser (Admin Form)
    participant SA as Server Action (createProduct)
    participant Auth as Supabase Auth Server (Admin Client)
    participant DB as Postgres DB (Supabase)
    participant Storage as Supabase Storage Bucket

    UI->>SA: POST formData (name, price, image, recipes)
    SA->>Auth: Ejecuta assertAdmin() - Verificación y descifrado de Session
    Auth-->>SA: session (user), rol, kitchenId y supabase client con sesion anon as admin
    
    SA->>DB: INSERT INTO products (name, kitchenId, ...)
    DB-->>SA: RETURNING id (newProduct.id)
    
    rect rgb(200, 220, 240)
        Note right of SA: Gestión de Imágenes
        alt if imageFile.size > 0
            SA->>Storage: uploadFileToStorage('menu-images', {kitchenId}/{newProduct.id}.ext, file)
            Storage-->>SA: return publicUrl
            SA->>DB: UPDATE products SET image_url = publicUrl WHERE id = newProduct.id
            DB-->>SA: success
        end
    end
    
    rect rgb(220, 240, 200)
        Note right of SA: Gestión de Escandallos (Recetas)
        alt if parsedRecipes.length > 0
            SA->>DB: supabase.rpc('rpc_sync_product_recipes', { p_parent_product_id, p_recipes })
            alt RPC fails (cycle_detected)
                DB-->>SA: EXCEPTION (cycle_detected o similar)
                SA->>DB: ROLLBACK manual - DELETE FROM products WHERE id = newProduct.id
                SA-->>UI: return { error: 'Referencia circular detectada...' }
            else RPC succeeds
                DB-->>SA: success
            end
        end
    end

    SA->>SA: revalidatePath("/admin/menu")
    SA-->>UI: return { success: true }
```

## 4. Hallazgos del QA

1. **Auth & Session (Supabase SDK)**: El token de sesión persiste en las **cookies** locales bajo los identificadores `sb-texlqagvwezyykfvxjxb-auth-token.*` y no en el LocalStorage (comportamiento ideal y esperado de Next.js SSR apps bajo Supabase Auth).
2. **Next.js 16 (Server Actions)**: La carga útil del Multipart (Form-Data) para la imagen es tramitada localmente sin errores en la subida, obteniendo la _Public URL_ desde `supabase.storage.from().getPublicUrl()`.
3. **Flujo Creado Correctamente**: Validamos satisfactoriamente interactuar con la consola de DevTools durante QA visual con `Producto de Prueba QA` apareciendo en la lista principal una vez retornado `success`.

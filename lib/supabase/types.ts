// Generado manualmente — reemplazar con: pnpm exec supabase gen types typescript --local
// cuando el proyecto Supabase este vinculado.
// Nota: GenericTable de @supabase/supabase-js requiere el campo Relationships.

export type UserRole = "super_admin" | "admin" | "staff" | "delivery" | "customer";
export type KitchenStatus = "active" | "inactive" | "suspended";
export type KitchenPlan = "free" | "starter" | "pro" | "enterprise";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "picked_up"
  | "delivered"
  | "cancelled";

export interface Database {
  public: {
    Tables: {
      kitchens: {
        Row: {
          id: string;
          name: string;
          slug: string;
          address: string | null;
          phone: string | null;
          logo_url: string | null;
          primary_color: string;
          secondary_color: string;
          description: string | null;
          business_hours: Record<string, { open: string; close: string; closed: boolean }> | null;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          plan: KitchenPlan;
          status: KitchenStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          address?: string | null;
          phone?: string | null;
          logo_url?: string | null;
          primary_color?: string;
          secondary_color?: string;
          description?: string | null;
          business_hours?: Record<string, { open: string; close: string; closed: boolean }> | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          plan?: KitchenPlan;
          status?: KitchenStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          address?: string | null;
          phone?: string | null;
          logo_url?: string | null;
          primary_color?: string;
          secondary_color?: string;
          description?: string | null;
          business_hours?: Record<string, { open: string; close: string; closed: boolean }> | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          plan?: KitchenPlan;
          status?: KitchenStatus;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          kitchen_id: string | null;
          role: UserRole;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          kitchen_id?: string | null;
          role?: UserRole;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          kitchen_id?: string | null;
          role?: UserRole;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      pending_invitations: {
        Row: {
          id: string;
          token: string;
          kitchen_id: string;
          role: UserRole;
          email: string;
          invited_by: string;
          expires_at: string;
          used_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          token?: string;
          kitchen_id: string;
          role: UserRole;
          email: string;
          invited_by: string;
          expires_at?: string;
          used_at?: string | null;
          created_at?: string;
        };
        Update: {
          role?: UserRole;
          expires_at?: string;
          used_at?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          kitchen_id: string;
          name: string;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          kitchen_id: string;
          name: string;
          position?: number;
          created_at?: string;
        };
        Update: {
          name?: string;
          position?: number;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          kitchen_id: string;
          category_id: string | null;
          name: string;
          description: string | null;
          price: number;
          image_url: string | null;
          available: boolean;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          kitchen_id: string;
          category_id?: string | null;
          name: string;
          description?: string | null;
          price: number;
          image_url?: string | null;
          available?: boolean;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          name?: string;
          description?: string | null;
          price?: number;
          image_url?: string | null;
          available?: boolean;
          position?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          kitchen_id: string;
          customer_id: string;
          delivery_person_id: string | null;
          status: OrderStatus;
          payment_status: PaymentStatus;
          total: number;
          delivery_address: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          kitchen_id: string;
          customer_id: string;
          delivery_person_id?: string | null;
          status?: OrderStatus;
          payment_status?: PaymentStatus;
          total: number;
          delivery_address?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          delivery_person_id?: string | null;
          status?: OrderStatus;
          payment_status?: PaymentStatus;
          delivery_address?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          quantity?: number;
          notes?: string | null;
        };
        Relationships: [];
      };
      ingredients: {
        Row: {
          id: string;
          kitchen_id: string;
          name: string;
          unit_measure: string;
          current_stock: number;
          average_cost: number;
          low_stock_threshold: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          kitchen_id: string;
          name: string;
          unit_measure: string;
          current_stock?: number;
          average_cost?: number;
          low_stock_threshold?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          unit_measure?: string;
          current_stock?: number;
          average_cost?: number;
          low_stock_threshold?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      recipes: {
        Row: {
          id: string;
          parent_product_id: string;
          ingredient_id: string | null;
          sub_product_id: string | null;
          quantity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_product_id: string;
          ingredient_id?: string | null;
          sub_product_id?: string | null;
          quantity: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          ingredient_id?: string | null;
          sub_product_id?: string | null;
          quantity?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      inventory_transactions: {
        Row: {
          id: string;
          kitchen_id: string;
          ingredient_id: string;
          type: "purchase" | "sale" | "waste" | "adjustment";
          quantity: number;
          unit_cost: number;
          reference_id: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          kitchen_id: string;
          ingredient_id: string;
          type: "purchase" | "sale" | "waste" | "adjustment";
          quantity: number;
          unit_cost?: number;
          reference_id?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          quantity?: number;
          unit_cost?: number;
          notes?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_my_kitchen_id: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      get_my_role: {
        Args: Record<string, never>;
        Returns: UserRole | null;
      };
      fn_would_create_cycle: {
        Args: { p_parent_product_id: string; p_proposed_sub_ids: string[] };
        Returns: boolean;
      };
      rpc_sync_product_recipes: {
        Args: {
          p_parent_product_id: string;
          p_recipes: { ingredient_id: string | null; sub_product_id: string | null; quantity: number }[];
        };
        Returns: void;
      };
    };
    Enums: {
      user_role: UserRole;
      kitchen_status: KitchenStatus;
      kitchen_plan: KitchenPlan;
      order_status: OrderStatus;
      payment_status: PaymentStatus;
      transaction_type: "purchase" | "sale" | "waste" | "adjustment";
      unit_measure: "g" | "ml" | "unit";
    };
    CompositeTypes: Record<string, never>;
  };
}

// ─── Tipos de consultas con joins ──────────────────────────────────────────────

export type OrderWithRelations = Database["public"]["Tables"]["orders"]["Row"] & {
  customer: { full_name: string | null; phone: string | null } | null;
  delivery_person: { full_name: string | null; phone: string | null } | null;
  order_items: {
    id: string;
    quantity: number;
    unit_price: number;
    notes: string | null;
    product: { name: string } | null;
  }[];
};

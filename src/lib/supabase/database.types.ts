export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      staff_profiles: {
        Row: {
          user_id: string;
          display_name: string;
          role:
            | "owner"
            | "admin"
            | "operations"
            | "support"
            | "marketing"
            | "viewer";
          status: "invited" | "active" | "suspended";
          last_login_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          display_name: string;
          role:
            | "owner"
            | "admin"
            | "operations"
            | "support"
            | "marketing"
            | "viewer";
          status?: "invited" | "active" | "suspended";
          last_login_at?: string | null;
        };
        Update: {
          display_name?: string;
          role?:
            | "owner"
            | "admin"
            | "operations"
            | "support"
            | "marketing"
            | "viewer";
          status?: "invited" | "active" | "suspended";
          last_login_at?: string | null;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          product_code: string;
          internal_name: string;
          status: "draft" | "active" | "archived";
          product_type: string | null;
          published_at: string | null;
          metadata: Json;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          product_code: string;
          internal_name: string;
          status?: "draft" | "active" | "archived";
          product_type?: string | null;
          published_at?: string | null;
          metadata?: Json;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          product_code?: string;
          internal_name?: string;
          status?: "draft" | "active" | "archived";
          product_type?: string | null;
          published_at?: string | null;
          metadata?: Json;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      product_translations: {
        Row: {
          product_id: string;
          locale: "th" | "en";
          name: string;
          short_description: string;
          description: string;
          slug: string;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          product_id: string;
          locale: "th" | "en";
          name: string;
          short_description?: string;
          description?: string;
          slug: string;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Update: {
          name?: string;
          short_description?: string;
          description?: string;
          slug?: string;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          sku: string;
          barcode: string | null;
          status: "active" | "inactive" | "archived";
          price_amount: number;
          compare_at_amount: number | null;
          currency: string;
          weight_grams: number | null;
          requires_shipping: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          sku: string;
          barcode?: string | null;
          status?: "active" | "inactive" | "archived";
          price_amount: number;
          compare_at_amount?: number | null;
          currency?: string;
          weight_grams?: number | null;
          requires_shipping?: boolean;
        };
        Update: {
          sku?: string;
          barcode?: string | null;
          status?: "active" | "inactive" | "archived";
          price_amount?: number;
          compare_at_amount?: number | null;
          weight_grams?: number | null;
          requires_shipping?: boolean;
        };
        Relationships: [];
      };
      product_media: {
        Row: {
          id: string;
          product_id: string;
          storage_bucket: "product-media";
          storage_path: string;
          media_type: "image";
          mime_type: "image/jpeg" | "image/png" | "image/webp";
          file_size: number;
          width: number;
          height: number;
          sort_order: number;
          is_primary: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id: string;
          product_id: string;
          storage_bucket?: "product-media";
          storage_path: string;
          media_type?: "image";
          mime_type: "image/jpeg" | "image/png" | "image/webp";
          file_size: number;
          width: number;
          height: number;
          sort_order: number;
          is_primary?: boolean;
          created_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          storage_path?: string;
          mime_type?: "image/jpeg" | "image/png" | "image/webp";
          file_size?: number;
          width?: number;
          height?: number;
          sort_order?: number;
          is_primary?: boolean;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      product_media_translations: {
        Row: {
          media_id: string;
          locale: "th" | "en";
          alt_text: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          media_id: string;
          locale: "th" | "en";
          alt_text?: string;
        };
        Update: {
          alt_text?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          before_data: Json | null;
          after_data: Json | null;
          request_id: string | null;
          ip_hash: string | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      admin_create_product: {
        Args: {
          p_product_id: string;
          p_product_code: string;
          p_internal_name: string;
          p_product_type: string;
          p_status: string;
          p_sku: string;
          p_price_amount: number;
          p_thai_name: string;
          p_thai_slug: string;
          p_thai_short_description: string;
          p_thai_description: string;
          p_english_name: string;
          p_english_slug: string;
          p_english_short_description: string;
          p_english_description: string;
          p_media: Json;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: { Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      about_sections: {
        Row: {
          body: string;
          branch_id: string | null;
          company_id: string;
          created_at: string;
          id: string;
          image_path: string | null;
          is_visible: boolean;
          sort_order: number;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          branch_id?: string | null;
          company_id: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          is_visible?: boolean;
          sort_order?: number;
          title?: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          branch_id?: string | null;
          company_id?: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          is_visible?: boolean;
          sort_order?: number;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'about_sections_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'about_sections_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      availability_events: {
        Row: {
          all_day: boolean;
          branch_id: string | null;
          capacity_override: number | null;
          color: string | null;
          company_id: string;
          created_at: string;
          ends_at: string;
          exdates: string[];
          id: string;
          kind: Database['public']['Enums']['availability_kind'];
          notes: string | null;
          recurrence_original_start: string | null;
          recurrence_parent_id: string | null;
          rrule: string | null;
          service_ids: string[] | null;
          starts_at: string;
          timezone: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          all_day?: boolean;
          branch_id?: string | null;
          capacity_override?: number | null;
          color?: string | null;
          company_id: string;
          created_at?: string;
          ends_at: string;
          exdates?: string[];
          id?: string;
          kind: Database['public']['Enums']['availability_kind'];
          notes?: string | null;
          recurrence_original_start?: string | null;
          recurrence_parent_id?: string | null;
          rrule?: string | null;
          service_ids?: string[] | null;
          starts_at: string;
          timezone?: string;
          title?: string;
          updated_at?: string;
        };
        Update: {
          all_day?: boolean;
          branch_id?: string | null;
          capacity_override?: number | null;
          color?: string | null;
          company_id?: string;
          created_at?: string;
          ends_at?: string;
          exdates?: string[];
          id?: string;
          kind?: Database['public']['Enums']['availability_kind'];
          notes?: string | null;
          recurrence_original_start?: string | null;
          recurrence_parent_id?: string | null;
          rrule?: string | null;
          service_ids?: string[] | null;
          starts_at?: string;
          timezone?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'availability_events_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'availability_events_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'availability_events_recurrence_parent_id_fkey';
            columns: ['recurrence_parent_id'];
            isOneToOne: false;
            referencedRelation: 'availability_events';
            referencedColumns: ['id'];
          },
        ];
      };
      booking_answers: {
        Row: {
          booking_id: string;
          company_id: string;
          created_at: string;
          field_id: string | null;
          id: string;
          label: string;
          type: Database['public']['Enums']['field_type'];
          updated_at: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          company_id: string;
          created_at?: string;
          field_id?: string | null;
          id?: string;
          label: string;
          type: Database['public']['Enums']['field_type'];
          updated_at?: string;
          value: NonNullable<Json>;
        };
        Update: {
          booking_id?: string;
          company_id?: string;
          created_at?: string;
          field_id?: string | null;
          id?: string;
          label?: string;
          type?: Database['public']['Enums']['field_type'];
          updated_at?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'booking_answers_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'bookings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'booking_answers_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'booking_answers_field_id_fkey';
            columns: ['field_id'];
            isOneToOne: false;
            referencedRelation: 'booking_fields';
            referencedColumns: ['id'];
          },
        ];
      };
      booking_events: {
        Row: {
          action: string;
          actor: string | null;
          booking_id: string;
          company_id: string;
          created_at: string;
          id: string;
          payload: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string | null;
          booking_id: string;
          company_id: string;
          created_at?: string;
          id?: string;
          payload?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          actor?: string | null;
          booking_id?: string;
          company_id?: string;
          created_at?: string;
          id?: string;
          payload?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'booking_events_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'bookings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'booking_events_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      booking_fields: {
        Row: {
          company_id: string;
          created_at: string;
          help_text: string | null;
          id: string;
          is_active: boolean;
          label: string;
          options: NonNullable<Json>;
          placeholder: string | null;
          required: boolean;
          service_id: string | null;
          sort_order: number;
          type: Database['public']['Enums']['field_type'];
          updated_at: string;
          validation: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          help_text?: string | null;
          id?: string;
          is_active?: boolean;
          label: string;
          options?: NonNullable<Json>;
          placeholder?: string | null;
          required?: boolean;
          service_id?: string | null;
          sort_order?: number;
          type: Database['public']['Enums']['field_type'];
          updated_at?: string;
          validation?: NonNullable<Json>;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          help_text?: string | null;
          id?: string;
          is_active?: boolean;
          label?: string;
          options?: NonNullable<Json>;
          placeholder?: string | null;
          required?: boolean;
          service_id?: string | null;
          sort_order?: number;
          type?: Database['public']['Enums']['field_type'];
          updated_at?: string;
          validation?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: 'booking_fields_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'booking_fields_service_id_fkey';
            columns: ['service_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
        ];
      };
      booking_items: {
        Row: {
          booking_id: string;
          company_id: string;
          created_at: string;
          discount: number;
          id: string;
          line_total: number;
          name: string;
          product_id: string | null;
          quantity: number;
          unit_price: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          company_id: string;
          created_at?: string;
          discount?: number;
          id?: string;
          line_total: number;
          name: string;
          product_id?: string | null;
          quantity: number;
          unit_price: number;
          updated_at?: string;
        };
        Update: {
          booking_id?: string;
          company_id?: string;
          created_at?: string;
          discount?: number;
          id?: string;
          line_total?: number;
          name?: string;
          product_id?: string | null;
          quantity?: number;
          unit_price?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'booking_items_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'bookings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'booking_items_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'booking_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
        ];
      };
      bookings: {
        Row: {
          block_ends_at: string;
          block_starts_at: string;
          branch_id: string;
          cancel_reason: string | null;
          cancelled_at: string | null;
          code: string;
          company_id: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          customer_email: string | null;
          customer_id: string;
          customer_name: string;
          customer_notes: string | null;
          customer_phone: string;
          discount_total: number;
          ends_at: string;
          id: string;
          internal_notes: string | null;
          privacy_consent_at: string | null;
          products_total: number;
          service_discount: number;
          service_id: string;
          service_name: string;
          service_price: number;
          source: string;
          starts_at: string;
          status: Database['public']['Enums']['booking_status'];
          total: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          block_ends_at: string;
          block_starts_at: string;
          branch_id: string;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          code?: string;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          currency: string;
          customer_email?: string | null;
          customer_id: string;
          customer_name: string;
          customer_notes?: string | null;
          customer_phone: string;
          discount_total?: number;
          ends_at: string;
          id?: string;
          internal_notes?: string | null;
          privacy_consent_at?: string | null;
          products_total?: number;
          service_discount?: number;
          service_id: string;
          service_name: string;
          service_price: number;
          source?: string;
          starts_at: string;
          status?: Database['public']['Enums']['booking_status'];
          total: number;
          updated_at?: string;
        };
        Update: {
          block_ends_at?: string;
          block_starts_at?: string;
          branch_id?: string;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          code?: string;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          customer_email?: string | null;
          customer_id?: string;
          customer_name?: string;
          customer_notes?: string | null;
          customer_phone?: string;
          discount_total?: number;
          ends_at?: string;
          id?: string;
          internal_notes?: string | null;
          privacy_consent_at?: string | null;
          products_total?: number;
          service_discount?: number;
          service_id?: string;
          service_name?: string;
          service_price?: number;
          source?: string;
          starts_at?: string;
          status?: Database['public']['Enums']['booking_status'];
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bookings_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customer_stats';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'bookings_service_id_fkey';
            columns: ['service_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
        ];
      };
      branch_catalog_items: {
        Row: {
          branch_id: string;
          company_id: string;
          created_at: string;
          is_active: boolean;
          item_id: string;
          price_override: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          branch_id: string;
          company_id: string;
          created_at?: string;
          is_active?: boolean;
          item_id: string;
          price_override?: number | null;
          updated_at?: string;
        };
        Update: {
          branch_id?: string;
          company_id?: string;
          created_at?: string;
          is_active?: boolean;
          item_id?: string;
          price_override?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'branch_catalog_items_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'branch_catalog_items_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'branch_catalog_items_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
        ];
      };
      branches: {
        Row: {
          address: string | null;
          city: string | null;
          company_id: string;
          cover_image_path: string | null;
          created_at: string;
          email: string | null;
          header: NonNullable<Json>;
          id: string;
          is_active: boolean;
          lat: number | null;
          lng: number | null;
          maps_url: string | null;
          name: string;
          own_availability: boolean;
          own_catalog: boolean;
          phone: string | null;
          show_sponsors: boolean;
          slug: string;
          sort_order: number;
          timezone: string | null;
          updated_at: string;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          city?: string | null;
          company_id: string;
          cover_image_path?: string | null;
          created_at?: string;
          email?: string | null;
          header?: NonNullable<Json>;
          id?: string;
          is_active?: boolean;
          lat?: number | null;
          lng?: number | null;
          maps_url?: string | null;
          name: string;
          own_availability?: boolean;
          own_catalog?: boolean;
          phone?: string | null;
          show_sponsors?: boolean;
          slug: string;
          sort_order?: number;
          timezone?: string | null;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Update: {
          address?: string | null;
          city?: string | null;
          company_id?: string;
          cover_image_path?: string | null;
          created_at?: string;
          email?: string | null;
          header?: NonNullable<Json>;
          id?: string;
          is_active?: boolean;
          lat?: number | null;
          lng?: number | null;
          maps_url?: string | null;
          name?: string;
          own_availability?: boolean;
          own_catalog?: boolean;
          phone?: string | null;
          show_sponsors?: boolean;
          slug?: string;
          sort_order?: number;
          timezone?: string | null;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'branches_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      catalog_item_details: {
        Row: {
          company_id: string;
          created_at: string;
          id: string;
          item_id: string;
          label: string;
          sort_order: number;
          updated_at: string;
          value: string | null;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          id?: string;
          item_id: string;
          label: string;
          sort_order?: number;
          updated_at?: string;
          value?: string | null;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          id?: string;
          item_id?: string;
          label?: string;
          sort_order?: number;
          updated_at?: string;
          value?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'catalog_item_details_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'catalog_item_details_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
        ];
      };
      catalog_item_photos: {
        Row: {
          alt: string | null;
          company_id: string;
          created_at: string;
          id: string;
          is_cover: boolean;
          item_id: string;
          path: string;
          sort_order: number;
          thumb_path: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          alt?: string | null;
          company_id: string;
          created_at?: string;
          id?: string;
          is_cover?: boolean;
          item_id: string;
          path: string;
          sort_order?: number;
          thumb_path?: string | null;
          updated_at?: string;
        };
        Update: {
          alt?: string | null;
          company_id?: string;
          created_at?: string;
          id?: string;
          is_cover?: boolean;
          item_id?: string;
          path?: string;
          sort_order?: number;
          thumb_path?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'catalog_item_photos_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'catalog_item_photos_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
        ];
      };
      catalog_items: {
        Row: {
          allow_in_booking: boolean;
          buffer_after_minutes: number;
          buffer_before_minutes: number;
          capacity: number;
          company_id: string;
          created_at: string;
          description: string | null;
          duration_minutes: number | null;
          id: string;
          is_active: boolean;
          is_featured: boolean;
          kind: Database['public']['Enums']['catalog_kind'];
          name: string;
          price: number;
          reference: string | null;
          short_description: string | null;
          sort_order: number;
          stock: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allow_in_booking?: boolean;
          buffer_after_minutes?: number;
          buffer_before_minutes?: number;
          capacity?: number;
          company_id: string;
          created_at?: string;
          description?: string | null;
          duration_minutes?: number | null;
          id?: string;
          is_active?: boolean;
          is_featured?: boolean;
          kind: Database['public']['Enums']['catalog_kind'];
          name: string;
          price: number;
          reference?: string | null;
          short_description?: string | null;
          sort_order?: number;
          stock?: number | null;
          updated_at?: string;
        };
        Update: {
          allow_in_booking?: boolean;
          buffer_after_minutes?: number;
          buffer_before_minutes?: number;
          capacity?: number;
          company_id?: string;
          created_at?: string;
          description?: string | null;
          duration_minutes?: number | null;
          id?: string;
          is_active?: boolean;
          is_featured?: boolean;
          kind?: Database['public']['Enums']['catalog_kind'];
          name?: string;
          price?: number;
          reference?: string | null;
          short_description?: string | null;
          sort_order?: number;
          stock?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'catalog_items_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      companies: {
        Row: {
          booking_settings: NonNullable<Json>;
          contact_email: string | null;
          contact_phone: string | null;
          created_at: string;
          currency: string;
          demo_expires_at: string | null;
          favicon_path: string | null;
          footer: NonNullable<Json>;
          hero_image_path: string | null;
          id: string;
          legal_name: string | null;
          locale: string;
          logo_path: string | null;
          name: string;
          primary_color: string | null;
          privacy_policy: string | null;
          privacy_updated_at: string | null;
          secondary_color: string | null;
          seo: NonNullable<Json>;
          site_config: Json | null;
          site_plan: string;
          slug: string;
          status: Database['public']['Enums']['company_status'];
          tax_id: string | null;
          timezone: string;
          updated_at: string;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          booking_settings?: NonNullable<Json>;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          currency?: string;
          demo_expires_at?: string | null;
          favicon_path?: string | null;
          footer?: NonNullable<Json>;
          hero_image_path?: string | null;
          id?: string;
          legal_name?: string | null;
          locale?: string;
          logo_path?: string | null;
          name: string;
          primary_color?: string | null;
          privacy_policy?: string | null;
          privacy_updated_at?: string | null;
          secondary_color?: string | null;
          seo?: NonNullable<Json>;
          site_config?: Json | null;
          site_plan?: string;
          slug: string;
          status?: Database['public']['Enums']['company_status'];
          tax_id?: string | null;
          timezone?: string;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Update: {
          booking_settings?: NonNullable<Json>;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          currency?: string;
          demo_expires_at?: string | null;
          favicon_path?: string | null;
          footer?: NonNullable<Json>;
          hero_image_path?: string | null;
          id?: string;
          legal_name?: string | null;
          locale?: string;
          logo_path?: string | null;
          name?: string;
          primary_color?: string | null;
          privacy_policy?: string | null;
          privacy_updated_at?: string | null;
          secondary_color?: string | null;
          seo?: NonNullable<Json>;
          site_config?: Json | null;
          site_plan?: string;
          slug?: string;
          status?: Database['public']['Enums']['company_status'];
          tax_id?: string | null;
          timezone?: string;
          updated_at?: string;
          whatsapp?: string | null;
        };
        Relationships: [];
      };
      company_invitations: {
        Row: {
          accepted_at: string | null;
          branch_ids: string[] | null;
          company_id: string;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by: string | null;
          role: Database['public']['Enums']['member_role'];
          token: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          branch_ids?: string[] | null;
          company_id: string;
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          role?: Database['public']['Enums']['member_role'];
          token?: string;
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          branch_ids?: string[] | null;
          company_id?: string;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          role?: Database['public']['Enums']['member_role'];
          token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'company_invitations_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      company_members: {
        Row: {
          branch_ids: string[] | null;
          company_id: string;
          created_at: string;
          id: string;
          role: Database['public']['Enums']['member_role'];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          branch_ids?: string[] | null;
          company_id: string;
          created_at?: string;
          id?: string;
          role: Database['public']['Enums']['member_role'];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          branch_ids?: string[] | null;
          company_id?: string;
          created_at?: string;
          id?: string;
          role?: Database['public']['Enums']['member_role'];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'company_members_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      customers: {
        Row: {
          anonymized_at: string | null;
          company_id: string;
          created_at: string;
          email: string | null;
          id: string;
          name: string;
          notes: string | null;
          phone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          anonymized_at?: string | null;
          company_id: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          name: string;
          notes?: string | null;
          phone: string;
          updated_at?: string;
        };
        Update: {
          anonymized_at?: string | null;
          company_id?: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          phone?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'customers_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      discounts: {
        Row: {
          branch_id: string | null;
          company_id: string;
          created_at: string;
          ends_at: string;
          id: string;
          is_active: boolean;
          item_id: string;
          label: string;
          starts_at: string | null;
          type: Database['public']['Enums']['discount_type'];
          updated_at: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          branch_id?: string | null;
          company_id: string;
          created_at?: string;
          ends_at: string;
          id?: string;
          is_active?: boolean;
          item_id: string;
          label?: string;
          starts_at?: string | null;
          type: Database['public']['Enums']['discount_type'];
          updated_at?: string;
          value: number;
        };
        Update: {
          branch_id?: string | null;
          company_id?: string;
          created_at?: string;
          ends_at?: string;
          id?: string;
          is_active?: boolean;
          item_id?: string;
          label?: string;
          starts_at?: string | null;
          type?: Database['public']['Enums']['discount_type'];
          updated_at?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'discounts_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'discounts_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'discounts_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
        ];
      };
      platform_admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      platform_currencies: {
        Row: {
          code: string;
          countries: string[];
          created_at: string;
          is_active: boolean;
          is_default: boolean;
          locale: string;
          sort_order: number;
          tax_note: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          countries?: string[];
          created_at?: string;
          is_active?: boolean;
          is_default?: boolean;
          locale: string;
          sort_order?: number;
          tax_note?: string;
          updated_at?: string;
        };
        Update: {
          code?: string;
          countries?: string[];
          created_at?: string;
          is_active?: boolean;
          is_default?: boolean;
          locale?: string;
          sort_order?: number;
          tax_note?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      platform_extras: {
        Row: {
          code: string;
          created_at: string;
          description: string;
          id: string;
          is_active: boolean;
          name: string;
          note: string;
          price_mode: string;
          prices: NonNullable<Json>;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          description?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          note?: string;
          price_mode?: string;
          prices?: NonNullable<Json>;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          note?: string;
          price_mode?: string;
          prices?: NonNullable<Json>;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      platform_leads: {
        Row: {
          billing: string | null;
          branches_count: number | null;
          business_name: string;
          city: string | null;
          contact_name: string;
          converted_company_id: string | null;
          country: string | null;
          created_at: string;
          currency: string | null;
          demo_slug: string | null;
          desired_slug: string | null;
          email: string;
          extras: string[];
          id: string;
          kind: string;
          message: string | null;
          notes: string | null;
          phone: string | null;
          plan_code: string | null;
          privacy_consent_at: string;
          sector: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          billing?: string | null;
          branches_count?: number | null;
          business_name: string;
          city?: string | null;
          contact_name: string;
          converted_company_id?: string | null;
          country?: string | null;
          created_at?: string;
          currency?: string | null;
          demo_slug?: string | null;
          desired_slug?: string | null;
          email: string;
          extras?: string[];
          id?: string;
          kind: string;
          message?: string | null;
          notes?: string | null;
          phone?: string | null;
          plan_code?: string | null;
          privacy_consent_at: string;
          sector?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          billing?: string | null;
          branches_count?: number | null;
          business_name?: string;
          city?: string | null;
          contact_name?: string;
          converted_company_id?: string | null;
          country?: string | null;
          created_at?: string;
          currency?: string | null;
          demo_slug?: string | null;
          desired_slug?: string | null;
          email?: string;
          extras?: string[];
          id?: string;
          kind?: string;
          message?: string | null;
          notes?: string | null;
          phone?: string | null;
          plan_code?: string | null;
          privacy_consent_at?: string;
          sector?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'platform_leads_converted_company_id_fkey';
            columns: ['converted_company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'platform_leads_plan_code_fkey';
            columns: ['plan_code'];
            isOneToOne: false;
            referencedRelation: 'platform_plans';
            referencedColumns: ['code'];
          },
        ];
      };
      platform_legal: {
        Row: {
          address: string;
          country: string;
          email: string;
          eu_representative: string;
          id: boolean;
          legal_name: string;
          phone: string;
          registry: string;
          tax_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string;
          country?: string;
          email?: string;
          eu_representative?: string;
          id?: boolean;
          legal_name?: string;
          phone?: string;
          registry?: string;
          tax_id?: string;
          updated_at?: string;
        };
        Update: {
          address?: string;
          country?: string;
          email?: string;
          eu_representative?: string;
          id?: boolean;
          legal_name?: string;
          phone?: string;
          registry?: string;
          tax_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      platform_plan_features: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          label: string;
          sort_order: number;
          updated_at: string;
          values: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label: string;
          sort_order?: number;
          updated_at?: string;
          values?: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label?: string;
          sort_order?: number;
          updated_at?: string;
          values?: NonNullable<Json>;
        };
        Relationships: [];
      };
      platform_plans: {
        Row: {
          code: string;
          created_at: string;
          cta_label: string;
          id: string;
          is_active: boolean;
          is_featured: boolean;
          name: string;
          prices: NonNullable<Json>;
          site_plan: string;
          sort_order: number;
          tagline: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          cta_label?: string;
          id?: string;
          is_active?: boolean;
          is_featured?: boolean;
          name: string;
          prices?: NonNullable<Json>;
          site_plan?: string;
          sort_order?: number;
          tagline?: string;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          cta_label?: string;
          id?: string;
          is_active?: boolean;
          is_featured?: boolean;
          name?: string;
          prices?: NonNullable<Json>;
          site_plan?: string;
          sort_order?: number;
          tagline?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      platform_showcases: {
        Row: {
          company_id: string;
          cover_path: string | null;
          created_at: string;
          daily_booking_limit: number;
          description: string;
          is_active: boolean;
          kind: string;
          login_email: string | null;
          niche: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          cover_path?: string | null;
          created_at?: string;
          daily_booking_limit?: number;
          description?: string;
          is_active?: boolean;
          kind?: string;
          login_email?: string | null;
          niche: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          cover_path?: string | null;
          created_at?: string;
          daily_booking_limit?: number;
          description?: string;
          is_active?: boolean;
          kind?: string;
          login_email?: string | null;
          niche?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'platform_showcases_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: true;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      reserved_slugs: {
        Row: {
          created_at: string;
          reason: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          reason?: string;
          slug: string;
        };
        Update: {
          created_at?: string;
          reason?: string;
          slug?: string;
        };
        Relationships: [];
      };
      service_products: {
        Row: {
          company_id: string;
          created_at: string;
          max_quantity: number;
          product_id: string;
          service_id: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          max_quantity?: number;
          product_id: string;
          service_id: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          max_quantity?: number;
          product_id?: string;
          service_id?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'service_products_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'service_products_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'service_products_service_id_fkey';
            columns: ['service_id'];
            isOneToOne: false;
            referencedRelation: 'catalog_items';
            referencedColumns: ['id'];
          },
        ];
      };
      social_links: {
        Row: {
          branch_id: string | null;
          company_id: string;
          created_at: string;
          id: string;
          is_visible: boolean;
          label: string | null;
          network: Database['public']['Enums']['social_network'];
          sort_order: number;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          branch_id?: string | null;
          company_id: string;
          created_at?: string;
          id?: string;
          is_visible?: boolean;
          label?: string | null;
          network: Database['public']['Enums']['social_network'];
          sort_order?: number;
          updated_at?: string;
          url: string;
        };
        Update: {
          branch_id?: string | null;
          company_id?: string;
          created_at?: string;
          id?: string;
          is_visible?: boolean;
          label?: string | null;
          network?: Database['public']['Enums']['social_network'];
          sort_order?: number;
          updated_at?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'social_links_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'social_links_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
      sponsors: {
        Row: {
          branch_id: string;
          company_id: string;
          created_at: string;
          description: string | null;
          id: string;
          image_path: string | null;
          is_visible: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          branch_id: string;
          company_id: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          is_visible?: boolean;
          name: string;
          sort_order?: number;
          updated_at?: string;
          url?: string | null;
        };
        Update: {
          branch_id?: string;
          company_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          is_visible?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'sponsors_branch_id_fkey';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'sponsors_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      customer_stats: {
        Row: {
          bookings_count: number | null;
          company_id: string;
          created_at: string;
          email: string | null;
          id: string;
          last_visit_at: string | null;
          name: string;
          next_booking_at: string | null;
          notes: string | null;
          phone: string;
          total_spent: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'customers_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: Json };
      admin_demo_limits: {
        Args: { p_branch: string; p_exclude?: string; p_from: string; p_to: string };
        Returns: Json;
      };
      admin_slot_inputs: {
        Args: { p_branch: string; p_exclude?: string; p_from: string; p_service: string; p_to: string };
        Returns: Json;
      };
      anonymize_customer: { Args: { p_customer: string }; Returns: number };
      apply_availability_plan: { Args: { p_plan: Json }; Returns: undefined };
      booking_capacity_cap: { Args: { p_branch: string; p_company: string; p_service: string }; Returns: number };
      booking_history: {
        Args: { p_booking: string };
        Returns: {
          action: string;
          actor_email: string;
          created_at: string;
          id: string;
          payload: Json;
        }[];
      };
      booking_transition_allowed: {
        Args: {
          p_from: Database['public']['Enums']['booking_status'];
          p_now?: string;
          p_starts_at: string;
          p_to: Database['public']['Enums']['booking_status'];
        };
        Returns: boolean;
      };
      can_access_branch: { Args: { p_branch: string; p_company: string }; Returns: boolean };
      can_see_revenue: { Args: { p_company: string }; Returns: boolean };
      cancel_booking_public: { Args: { p_code: string; p_company: string }; Returns: Json };
      change_booking_status: {
        Args: { p_booking: string; p_reason?: string; p_to: Database['public']['Enums']['booking_status'] };
        Returns: Json;
      };
      check_slug: { Args: { p_slug: string }; Returns: string };
      company_storage_usage: { Args: { p_company: string }; Returns: number };
      console_companies: {
        Args: Record<PropertyKey, never>;
        Returns: {
          bookings_this_month: number;
          branches_count: number;
          created_at: string;
          id: string;
          is_panel_demo: boolean;
          is_showcase: boolean;
          name: string;
          site_plan: string;
          slug: string;
          status: Database['public']['Enums']['company_status'];
        }[];
      };
      console_demos: {
        Args: Record<PropertyKey, never>;
        Returns: {
          bookings_count: number;
          contact_name: string;
          created_at: string;
          demo_expires_at: string;
          id: string;
          name: string;
          owner_email: string;
          owner_joined: boolean;
          phone: string;
          slug: string;
          status: Database['public']['Enums']['company_status'];
        }[];
      };
      create_booking: { Args: { p_payload: Json }; Returns: Json };
      create_booking_admin: { Args: { p_payload: Json }; Returns: Json };
      create_booking_core: {
        Args: { p_actor: string; p_force: boolean; p_payload: Json; p_source: string };
        Returns: Json;
      };
      create_company: {
        Args: { p_currency?: string; p_name: string; p_owner_email: string; p_slug: string; p_timezone?: string };
        Returns: Json;
      };
      create_demo: { Args: { p_payload: Json }; Returns: Json };
      create_lead: { Args: { p_payload: Json }; Returns: string };
      currency_digits: { Args: { p_currency: string }; Returns: number };
      dashboard_bookings: {
        Args: { p_branch: string; p_company: string; p_from: string; p_to: string };
        Returns: {
          block_ends_at: string;
          block_starts_at: string;
          branch_id: string;
          cancel_reason: string | null;
          cancelled_at: string | null;
          code: string;
          company_id: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          customer_email: string | null;
          customer_id: string;
          customer_name: string;
          customer_notes: string | null;
          customer_phone: string;
          discount_total: number;
          ends_at: string;
          id: string;
          internal_notes: string | null;
          privacy_consent_at: string | null;
          products_total: number;
          service_discount: number;
          service_id: string;
          service_name: string;
          service_price: number;
          source: string;
          starts_at: string;
          status: Database['public']['Enums']['booking_status'];
          total: number;
          updated_at: string;
        }[];
        SetofOptions: {
          from: '*';
          to: 'bookings';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      dashboard_branches: { Args: { p_branch: string; p_company: string }; Returns: string[] };
      dashboard_by_branch: { Args: { p_company: string; p_from: string; p_to: string }; Returns: Json };
      dashboard_check_range: { Args: { p_from: string; p_to: string }; Returns: undefined };
      dashboard_heatmap: { Args: { p_branch: string; p_company: string; p_from: string; p_to: string }; Returns: Json };
      dashboard_kpis: { Args: { p_branch: string; p_company: string; p_from: string; p_to: string }; Returns: Json };
      dashboard_period: { Args: { p_branch: string; p_company: string; p_from: string; p_to: string }; Returns: Json };
      dashboard_timeseries: {
        Args: { p_branch: string; p_bucket?: string; p_company: string; p_from: string; p_to: string };
        Returns: Json;
      };
      dashboard_top_products: {
        Args: { p_branch: string; p_company: string; p_from: string; p_limit?: number; p_to: string };
        Returns: Json;
      };
      dashboard_top_services: {
        Args: { p_branch: string; p_company: string; p_from: string; p_limit?: number; p_to: string };
        Returns: Json;
      };
      dashboard_tz: { Args: { p_branch: string; p_company: string }; Returns: string };
      delete_demo: { Args: { p_company: string }; Returns: Json };
      demo_limits: { Args: { p_branch: string; p_exclude?: string; p_from: string; p_to: string }; Returns: Json };
      discount_amount: {
        Args: {
          p_base: number;
          p_digits: number;
          p_type: Database['public']['Enums']['discount_type'];
          p_value: number;
        };
        Returns: number;
      };
      effective_addons: {
        Args: { p_at?: string; p_branch: string; p_service: string };
        Returns: {
          base_price: number;
          cover_alt: string;
          cover_path: string;
          currency: string;
          discount_amount: number;
          discount_ends_at: string;
          discount_id: string;
          discount_label: string;
          discount_type: Database['public']['Enums']['discount_type'];
          discount_value: number;
          final_price: number;
          item_id: string;
          max_quantity: number;
          name: string;
          reference: string;
          short_description: string;
          stock: number;
        }[];
      };
      effective_catalog: {
        Args: { p_at?: string; p_branch: string };
        Returns: {
          allow_in_booking: boolean;
          base_price: number;
          buffer_after_minutes: number;
          buffer_before_minutes: number;
          capacity: number;
          cover_alt: string;
          cover_path: string;
          currency: string;
          description: string;
          discount_amount: number;
          discount_ends_at: string;
          discount_id: string;
          discount_label: string;
          discount_type: Database['public']['Enums']['discount_type'];
          discount_value: number;
          duration_minutes: number;
          final_price: number;
          is_featured: boolean;
          item_id: string;
          kind: Database['public']['Enums']['catalog_kind'];
          name: string;
          reference: string;
          short_description: string;
          sort_order: number;
          stock: number;
        }[];
      };
      extend_demo: { Args: { p_company: string; p_days: number }; Returns: Json };
      find_bookings: { Args: { p_company: string; p_email?: string; p_phone?: string }; Returns: Json };
      formalize_demo: { Args: { p_company: string; p_plan_code: string; p_slug?: string }; Returns: Json };
      generate_booking_code: { Args: Record<PropertyKey, never>; Returns: string };
      get_booking_form: { Args: { p_branch_slug: string; p_service_id: string; p_slug: string }; Returns: Json };
      get_booking_public: { Args: { p_code: string; p_company: string }; Returns: Json };
      get_company_by_slug: { Args: { p_slug: string }; Returns: Json };
      get_invitation: { Args: { p_token: string }; Returns: Json };
      get_public_branch: { Args: { p_branch_slug: string; p_slug: string }; Returns: Json };
      get_public_item: { Args: { p_branch_slug: string; p_item_id: string; p_slug: string }; Returns: Json };
      get_public_plans: { Args: Record<PropertyKey, never>; Returns: Json };
      get_public_privacy: { Args: { p_slug: string }; Returns: Json };
      get_public_site: { Args: { p_slug: string }; Returns: Json };
      get_public_sitemap: { Args: { p_slug: string }; Returns: Json };
      get_slot_inputs: {
        Args: { p_branch: string; p_exclude?: string; p_from: string; p_service: string; p_to: string };
        Returns: Json;
      };
      has_company_role: {
        Args: { p_company: string; p_roles?: Database['public']['Enums']['member_role'][] };
        Returns: boolean;
      };
      is_hex_color: { Args: { p_color: string }; Returns: boolean };
      is_panel_demo: { Args: { p_company: string }; Returns: boolean };
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_valid_timezone: { Args: { p_tz: string }; Returns: boolean };
      list_company_members: {
        Args: { p_company: string };
        Returns: {
          branch_ids: string[];
          created_at: string;
          email: string;
          id: string;
          last_sign_in_at: string;
          role: Database['public']['Enums']['member_role'];
          user_id: string;
        }[];
      };
      lock_booking_for_admin: {
        Args: { p_booking: string };
        Returns: {
          block_ends_at: string;
          block_starts_at: string;
          branch_id: string;
          cancel_reason: string | null;
          cancelled_at: string | null;
          code: string;
          company_id: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          customer_email: string | null;
          customer_id: string;
          customer_name: string;
          customer_notes: string | null;
          customer_phone: string;
          discount_total: number;
          ends_at: string;
          id: string;
          internal_notes: string | null;
          privacy_consent_at: string | null;
          products_total: number;
          service_discount: number;
          service_id: string;
          service_name: string;
          service_price: number;
          source: string;
          starts_at: string;
          status: Database['public']['Enums']['booking_status'];
          total: number;
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'bookings';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      mask_name: { Args: { p_name: string }; Returns: string };
      panel_demo_login: { Args: Record<PropertyKey, never>; Returns: Json };
      pick_discount: {
        Args: {
          p_at: string;
          p_base: number;
          p_branch: string;
          p_digits: number;
          p_discounts: Database['public']['Tables']['discounts']['Row'][];
        };
        Returns: {
          amount: number;
          discount_id: string;
        }[];
      };
      ping: { Args: Record<PropertyKey, never>; Returns: string };
      platform_currency_for: {
        Args: { p_country: string };
        Returns: {
          code: string;
          countries: string[];
          created_at: string;
          is_active: boolean;
          is_default: boolean;
          locale: string;
          sort_order: number;
          tax_note: string;
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'platform_currencies';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      platform_slug_check: { Args: { p_base: string }; Returns: Json };
      public_branch: {
        Args: { p_branch_slug: string; p_company: string };
        Returns: {
          address: string | null;
          city: string | null;
          company_id: string;
          cover_image_path: string | null;
          created_at: string;
          email: string | null;
          header: NonNullable<Json>;
          id: string;
          is_active: boolean;
          lat: number | null;
          lng: number | null;
          maps_url: string | null;
          name: string;
          own_availability: boolean;
          own_catalog: boolean;
          phone: string | null;
          show_sponsors: boolean;
          slug: string;
          sort_order: number;
          timezone: string | null;
          updated_at: string;
          whatsapp: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'branches';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      public_catalog: {
        Args: { p_branch: string };
        Returns: {
          description: string;
          item: Json;
          item_id: string;
          kind: Database['public']['Enums']['catalog_kind'];
          name: string;
          sort_order: number;
        }[];
      };
      public_company: {
        Args: { p_slug: string };
        Returns: {
          booking_settings: NonNullable<Json>;
          contact_email: string | null;
          contact_phone: string | null;
          created_at: string;
          currency: string;
          demo_expires_at: string | null;
          favicon_path: string | null;
          footer: NonNullable<Json>;
          hero_image_path: string | null;
          id: string;
          legal_name: string | null;
          locale: string;
          logo_path: string | null;
          name: string;
          primary_color: string | null;
          privacy_policy: string | null;
          privacy_updated_at: string | null;
          secondary_color: string | null;
          seo: NonNullable<Json>;
          site_config: Json | null;
          site_plan: string;
          slug: string;
          status: Database['public']['Enums']['company_status'];
          tax_id: string | null;
          timezone: string;
          updated_at: string;
          whatsapp: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'companies';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      public_socials: { Args: { p_branch: string; p_company: string }; Returns: Json };
      reorder_rows: { Args: { p_ids: string[]; p_table: string }; Returns: undefined };
      reschedule_booking: {
        Args: { p_booking: string; p_capacity?: number; p_force?: boolean; p_starts_at: string };
        Returns: Json;
      };
      reset_panel_demo: { Args: { p_company: string }; Returns: undefined };
      service_fields: {
        Args: { p_company: string; p_service: string };
        Returns: {
          company_id: string;
          created_at: string;
          help_text: string | null;
          id: string;
          is_active: boolean;
          label: string;
          options: NonNullable<Json>;
          placeholder: string | null;
          required: boolean;
          service_id: string | null;
          sort_order: number;
          type: Database['public']['Enums']['field_type'];
          updated_at: string;
          validation: NonNullable<Json>;
        }[];
        SetofOptions: {
          from: '*';
          to: 'booking_fields';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      showcase_daily_limit: { Args: { p_company: string }; Returns: number };
      slug_status: { Args: { p_slug: string }; Returns: string };
      try_uuid: { Args: { p_value: string }; Returns: string };
      update_booking_admin: { Args: { p_booking: string; p_payload: Json }; Returns: Json };
      upsert_catalog_item: { Args: { p_payload: Json }; Returns: string };
      validate_booking_answers: { Args: { p_answers: Json; p_company: string; p_service: string }; Returns: Json };
    };
    Enums: {
      availability_kind: 'open' | 'closed';
      booking_status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
      catalog_kind: 'service' | 'product';
      company_status: 'active' | 'suspended';
      discount_type: 'percent' | 'fixed';
      field_type: 'text' | 'textarea' | 'select' | 'multiselect' | 'radio' | 'checkbox' | 'number' | 'date';
      member_role: 'owner' | 'admin' | 'staff';
      social_network:
        | 'facebook'
        | 'instagram'
        | 'tiktok'
        | 'x'
        | 'youtube'
        | 'linkedin'
        | 'whatsapp'
        | 'website'
        | 'email'
        | 'phone'
        | 'other';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      availability_kind: ['open', 'closed'],
      booking_status: ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'],
      catalog_kind: ['service', 'product'],
      company_status: ['active', 'suspended'],
      discount_type: ['percent', 'fixed'],
      field_type: ['text', 'textarea', 'select', 'multiselect', 'radio', 'checkbox', 'number', 'date'],
      member_role: ['owner', 'admin', 'staff'],
      social_network: [
        'facebook',
        'instagram',
        'tiktok',
        'x',
        'youtube',
        'linkedin',
        'whatsapp',
        'website',
        'email',
        'phone',
        'other',
      ],
    },
  },
} as const;

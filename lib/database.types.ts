export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      booking_players: {
        Row: {
          added_at: string
          booking_id: string
          id: string
          is_organizer: boolean
          profile_id: string
        }
        Insert: {
          added_at?: string
          booking_id: string
          id?: string
          is_organizer?: boolean
          profile_id: string
        }
        Update: {
          added_at?: string
          booking_id?: string
          id?: string
          is_organizer?: boolean
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_players_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_players_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "court_availability"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_players_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "member_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_players_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          cancelled_at: string | null
          cancelled_by: string | null
          court_id: string
          created_at: string
          created_by: string
          duration_minutes: number
          end_at: string
          id: string
          start_at: string
          status: string
        }
        Insert: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          court_id: string
          created_at?: string
          created_by: string
          duration_minutes: number
          end_at: string
          id?: string
          start_at: string
          status?: string
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          court_id?: string
          created_at?: string
          created_by?: string
          duration_minutes?: number
          end_at?: string
          id?: string
          start_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "member_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_court_id_fkey"
            columns: ["court_id"]
            isOneToOne: false
            referencedRelation: "courts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "member_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      club_settings: {
        Row: {
          booking_window_days: number
          close_hour: number
          id: boolean
          max_active_bookings_per_member: number
          open_hour: number
          release_hour: number
          timezone: string
          updated_at: string
        }
        Insert: {
          booking_window_days?: number
          close_hour?: number
          id?: boolean
          max_active_bookings_per_member?: number
          open_hour?: number
          release_hour?: number
          timezone?: string
          updated_at?: string
        }
        Update: {
          booking_window_days?: number
          close_hour?: number
          id?: boolean
          max_active_bookings_per_member?: number
          open_hour?: number
          release_hour?: number
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      court_durations: {
        Row: {
          court_id: string
          duration_minutes: number
        }
        Insert: {
          court_id: string
          duration_minutes: number
        }
        Update: {
          court_id?: string
          duration_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "court_durations_court_id_fkey"
            columns: ["court_id"]
            isOneToOne: false
            referencedRelation: "courts"
            referencedColumns: ["id"]
          },
        ]
      }
      courts: {
        Row: {
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        Insert: {
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          role: string
          status: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string
          id: string
          phone?: string | null
          role?: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: string
          status?: string
        }
        Relationships: []
      }
      program_registrations: {
        Row: {
          cancelled_at: string | null
          id: string
          payment_status: string
          profile_id: string
          program_id: string
          registered_at: string
          status: string
          waitlist_position: number | null
        }
        Insert: {
          cancelled_at?: string | null
          id?: string
          payment_status?: string
          profile_id: string
          program_id: string
          registered_at?: string
          status?: string
          waitlist_position?: number | null
        }
        Update: {
          cancelled_at?: string | null
          id?: string
          payment_status?: string
          profile_id?: string
          program_id?: string
          registered_at?: string
          status?: string
          waitlist_position?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "program_registrations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "member_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_registrations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_registrations_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "program_availability"
            referencedColumns: ["program_id"]
          },
          {
            foreignKeyName: "program_registrations_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          capacity: number
          created_at: string
          created_by: string | null
          description: string | null
          end_at: string
          id: string
          instructor_name: string | null
          price_cents: number | null
          start_at: string
          status: string
          title: string
        }
        Insert: {
          capacity: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_at: string
          id?: string
          instructor_name?: string | null
          price_cents?: number | null
          start_at: string
          status?: string
          title: string
        }
        Update: {
          capacity?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_at?: string
          id?: string
          instructor_name?: string | null
          price_cents?: number | null
          start_at?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "programs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "member_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      court_availability: {
        Row: {
          court_id: string | null
          duration_minutes: number | null
          end_at: string | null
          id: string | null
          start_at: string | null
        }
        Insert: {
          court_id?: string | null
          duration_minutes?: number | null
          end_at?: string | null
          id?: string | null
          start_at?: string | null
        }
        Update: {
          court_id?: string | null
          duration_minutes?: number | null
          end_at?: string | null
          id?: string | null
          start_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_court_id_fkey"
            columns: ["court_id"]
            isOneToOne: false
            referencedRelation: "courts"
            referencedColumns: ["id"]
          },
        ]
      }
      member_directory: {
        Row: {
          full_name: string | null
          id: string | null
        }
        Insert: {
          full_name?: string | null
          id?: string | null
        }
        Update: {
          full_name?: string | null
          id?: string | null
        }
        Relationships: []
      }
      program_availability: {
        Row: {
          capacity: number | null
          program_id: string | null
          registered_count: number | null
          waitlisted_count: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      cancel_booking: {
        Args: { p_booking_id: string }
        Returns: {
          cancelled_at: string | null
          cancelled_by: string | null
          court_id: string
          created_at: string
          created_by: string
          duration_minutes: number
          end_at: string
          id: string
          start_at: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_registration: {
        Args: { p_registration_id: string }
        Returns: {
          cancelled_at: string | null
          id: string
          payment_status: string
          profile_id: string
          program_id: string
          registered_at: string
          status: string
          waitlist_position: number | null
        }
        SetofOptions: {
          from: "*"
          to: "program_registrations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      compute_release_instant: {
        Args: {
          release_hour: number
          slot_date: string
          tz: string
          window_days: number
        }
        Returns: string
      }
      create_booking: {
        Args: {
          p_court_id: string
          p_duration_minutes: number
          p_start_at: string
          p_tagged_profile_ids?: string[]
        }
        Returns: {
          cancelled_at: string | null
          cancelled_by: string | null
          court_id: string
          created_at: string
          created_by: string
          duration_minutes: number
          end_at: string
          id: string
          start_at: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      is_admin: { Args: never; Returns: boolean }
      is_booking_participant: {
        Args: { p_booking_id: string }
        Returns: boolean
      }
      register_for_program: {
        Args: { p_program_id: string }
        Returns: {
          cancelled_at: string | null
          id: string
          payment_status: string
          profile_id: string
          program_id: string
          registered_at: string
          status: string
          waitlist_position: number | null
        }
        SetofOptions: {
          from: "*"
          to: "program_registrations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_registration_payment_status: {
        Args: { p_registration_id: string; p_status: string }
        Returns: {
          cancelled_at: string | null
          id: string
          payment_status: string
          profile_id: string
          program_id: string
          registered_at: string
          status: string
          waitlist_position: number | null
        }
        SetofOptions: {
          from: "*"
          to: "program_registrations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const


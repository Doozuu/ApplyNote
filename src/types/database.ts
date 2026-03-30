export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          application_id: string | null
          asset_id: string | null
          body: string | null
          created_at: string
          id: string
          schedule_event_id: string | null
          title: string
          type: Database["public"]["Enums"]["activity_type"]
          user_id: string
        }
        Insert: {
          application_id?: string | null
          asset_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          schedule_event_id?: string | null
          title: string
          type: Database["public"]["Enums"]["activity_type"]
          user_id: string
        }
        Update: {
          application_id?: string | null
          asset_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          schedule_event_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["activity_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_schedule_event_id_fkey"
            columns: ["schedule_event_id"]
            isOneToOne: false
            referencedRelation: "schedule_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      application_asset_links: {
        Row: {
          application_id: string
          asset_id: string
          created_at: string
          id: string
          usage_type: Database["public"]["Enums"]["asset_link_usage_type"]
        }
        Insert: {
          application_id: string
          asset_id: string
          created_at?: string
          id?: string
          usage_type?: Database["public"]["Enums"]["asset_link_usage_type"]
        }
        Update: {
          application_id?: string
          asset_id?: string
          created_at?: string
          id?: string
          usage_type?: Database["public"]["Enums"]["asset_link_usage_type"]
        }
        Relationships: [
          {
            foreignKeyName: "application_asset_links_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_asset_links_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      application_stage_histories: {
        Row: {
          application_id: string
          changed_at: string
          changed_by: string
          id: string
          memo: string | null
          next_stage: Database["public"]["Enums"]["application_stage"]
          previous_stage:
            | Database["public"]["Enums"]["application_stage"]
            | null
        }
        Insert: {
          application_id: string
          changed_at?: string
          changed_by: string
          id?: string
          memo?: string | null
          next_stage: Database["public"]["Enums"]["application_stage"]
          previous_stage?:
            | Database["public"]["Enums"]["application_stage"]
            | null
        }
        Update: {
          application_id?: string
          changed_at?: string
          changed_by?: string
          id?: string
          memo?: string | null
          next_stage?: Database["public"]["Enums"]["application_stage"]
          previous_stage?:
            | Database["public"]["Enums"]["application_stage"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "application_stage_histories_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_stage_histories_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          applied_at: string | null
          company_group: Database["public"]["Enums"]["company_group"] | null
          company_name: string
          created_at: string
          current_stage: Database["public"]["Enums"]["application_stage"]
          deadline_at: string | null
          employment_type: string | null
          ended_at: string | null
          id: string
          industry: string | null
          last_activity_at: string | null
          location: string | null
          notes: string | null
          posting_summary: string | null
          posting_title: string | null
          posting_url: string | null
          result_announced_at: string | null
          result_status: Database["public"]["Enums"]["result_status"]
          role_name: string
          salary_info: string | null
          source_platform: Database["public"]["Enums"]["source_platform"]
          updated_at: string
          user_id: string
        }
        Insert: {
          applied_at?: string | null
          company_group?: Database["public"]["Enums"]["company_group"] | null
          company_name: string
          created_at?: string
          current_stage?: Database["public"]["Enums"]["application_stage"]
          deadline_at?: string | null
          employment_type?: string | null
          ended_at?: string | null
          id?: string
          industry?: string | null
          last_activity_at?: string | null
          location?: string | null
          notes?: string | null
          posting_summary?: string | null
          posting_title?: string | null
          posting_url?: string | null
          result_announced_at?: string | null
          result_status?: Database["public"]["Enums"]["result_status"]
          role_name: string
          salary_info?: string | null
          source_platform?: Database["public"]["Enums"]["source_platform"]
          updated_at?: string
          user_id: string
        }
        Update: {
          applied_at?: string | null
          company_group?: Database["public"]["Enums"]["company_group"] | null
          company_name?: string
          created_at?: string
          current_stage?: Database["public"]["Enums"]["application_stage"]
          deadline_at?: string | null
          employment_type?: string | null
          ended_at?: string | null
          id?: string
          industry?: string | null
          last_activity_at?: string | null
          location?: string | null
          notes?: string | null
          posting_summary?: string | null
          posting_title?: string | null
          posting_url?: string | null
          result_announced_at?: string | null
          result_status?: Database["public"]["Enums"]["result_status"]
          role_name?: string
          salary_info?: string | null
          source_platform?: Database["public"]["Enums"]["source_platform"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_tag_links: {
        Row: {
          asset_id: string
          id: string
          tag_id: string
        }
        Insert: {
          asset_id: string
          id?: string
          tag_id: string
        }
        Update: {
          asset_id?: string
          id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_tag_links_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_tag_links_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          content_text: string | null
          created_at: string
          external_url: string | null
          file_url: string | null
          id: string
          source_asset_id: string | null
          title: string
          type: Database["public"]["Enums"]["asset_type"]
          updated_at: string
          user_id: string
          version_label: string | null
        }
        Insert: {
          content_text?: string | null
          created_at?: string
          external_url?: string | null
          file_url?: string | null
          id?: string
          source_asset_id?: string | null
          title: string
          type: Database["public"]["Enums"]["asset_type"]
          updated_at?: string
          user_id: string
          version_label?: string | null
        }
        Update: {
          content_text?: string | null
          created_at?: string
          external_url?: string | null
          file_url?: string | null
          id?: string
          source_asset_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["asset_type"]
          updated_at?: string
          user_id?: string
          version_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assets_source_asset_id_fkey"
            columns: ["source_asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cover_letter_items: {
        Row: {
          answer: string
          asset_id: string
          created_at: string
          id: string
          question: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          answer: string
          asset_id: string
          created_at?: string
          id?: string
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          asset_id?: string
          created_at?: string
          id?: string
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cover_letter_items_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          channel: string
          created_at: string
          delivered_at: string | null
          id: string
          read_at: string | null
          related_entity_id: string | null
          related_entity_type: string | null
          scheduled_for: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          body?: string | null
          channel?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          related_entity_id?: string | null
          related_entity_type?: string | null
          scheduled_for?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string | null
          channel?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          related_entity_id?: string | null
          related_entity_type?: string | null
          scheduled_for?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posting_parse_results: {
        Row: {
          application_id: string | null
          created_at: string
          id: string
          parsed_company_name: string | null
          parsed_deadline_at: string | null
          parsed_preferences: Json | null
          parsed_process: Json | null
          parsed_requirements: Json | null
          parsed_role_name: string | null
          parsed_summary: string | null
          parser_name: string | null
          raw_html_snapshot: string | null
          source_url: string
          user_id: string
        }
        Insert: {
          application_id?: string | null
          created_at?: string
          id?: string
          parsed_company_name?: string | null
          parsed_deadline_at?: string | null
          parsed_preferences?: Json | null
          parsed_process?: Json | null
          parsed_requirements?: Json | null
          parsed_role_name?: string | null
          parsed_summary?: string | null
          parser_name?: string | null
          raw_html_snapshot?: string | null
          source_url: string
          user_id: string
        }
        Update: {
          application_id?: string | null
          created_at?: string
          id?: string
          parsed_company_name?: string | null
          parsed_deadline_at?: string | null
          parsed_preferences?: Json | null
          parsed_process?: Json | null
          parsed_requirements?: Json | null
          parsed_role_name?: string | null
          parsed_summary?: string | null
          parser_name?: string | null
          raw_html_snapshot?: string | null
          source_url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posting_parse_results_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posting_parse_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          default_application_view: string
          email: string
          has_seen_dashboard_guide: boolean
          id: string
          name: string | null
          target_industries: string[]
          target_roles: string[]
          updated_at: string
        }
        Insert: {
          created_at?: string
          default_application_view?: string
          email: string
          has_seen_dashboard_guide?: boolean
          id: string
          name?: string | null
          target_industries?: string[]
          target_roles?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_application_view?: string
          email?: string
          has_seen_dashboard_guide?: boolean
          id?: string
          name?: string | null
          target_industries?: string[]
          target_roles?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      schedule_events: {
        Row: {
          all_day: boolean
          application_id: string | null
          created_at: string
          description: string | null
          end_at: string | null
          id: string
          reminder_offset_days: number[]
          stage: Database["public"]["Enums"]["application_stage"] | null
          start_at: string
          status: Database["public"]["Enums"]["event_status"]
          title: string
          type: Database["public"]["Enums"]["event_type"]
          updated_at: string
          user_id: string
        }
        Insert: {
          all_day?: boolean
          application_id?: string | null
          created_at?: string
          description?: string | null
          end_at?: string | null
          id?: string
          reminder_offset_days?: number[]
          stage?: Database["public"]["Enums"]["application_stage"] | null
          start_at: string
          status?: Database["public"]["Enums"]["event_status"]
          title: string
          type: Database["public"]["Enums"]["event_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          all_day?: boolean
          application_id?: string | null
          created_at?: string
          description?: string | null
          end_at?: string | null
          id?: string
          reminder_offset_days?: number[]
          stage?: Database["public"]["Enums"]["application_stage"] | null
          start_at?: string
          status?: Database["public"]["Enums"]["event_status"]
          title?: string
          type?: Database["public"]["Enums"]["event_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_events_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          category: string
          created_at: string
          id: string
          name: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tags_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      analytics_overview_view: {
        Row: {
          avg_process_days: number | null
          document_pass_or_beyond_count: number | null
          interview_or_beyond_count: number | null
          offer_count: number | null
          total_applications: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      application_stage_overview_view: {
        Row: {
          applied_count: number | null
          document_pass_count: number | null
          interview_count: number | null
          offer_count: number | null
          rejected_count: number | null
          test_or_assignment_count: number | null
          user_id: string | null
          withdrawn_count: number | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_overview_view: {
        Row: {
          active_applications: number | null
          result_followup_needed_count: number | null
          this_week_events_count: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_application_trend_view: {
        Row: {
          application_count: number | null
          month_bucket: string | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      activity_type:
        | "application_created"
        | "stage_changed"
        | "result_changed"
        | "event_created"
        | "event_updated"
        | "asset_created"
        | "asset_linked"
      application_stage:
        | "interested"
        | "planned"
        | "applied"
        | "document_pass"
        | "test_or_assignment"
        | "first_interview"
        | "second_interview"
        | "final_interview"
        | "offer"
        | "rejected"
        | "withdrawn"
      asset_link_usage_type: "submitted" | "reference" | "draft" | "prep"
      asset_type:
        | "resume"
        | "cover_letter"
        | "portfolio"
        | "assignment"
        | "interview_note"
        | "document"
      company_group:
        | "large_enterprise"
        | "mid_sized"
        | "startup"
        | "public"
        | "foreign_company"
        | "other"
      event_status: "scheduled" | "completed" | "cancelled"
      event_type:
        | "deadline"
        | "submission"
        | "coding_test"
        | "assignment"
        | "interview"
        | "result_expected"
        | "custom"
      notification_type:
        | "deadline_reminder"
        | "event_reminder"
        | "result_followup"
        | "system"
      result_status: "pending" | "passed" | "failed" | "cancelled"
      source_platform:
        | "saramin"
        | "jobkorea"
        | "wanted"
        | "linkedin"
        | "company_site"
        | "other"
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
  public: {
    Enums: {
      activity_type: [
        "application_created",
        "stage_changed",
        "result_changed",
        "event_created",
        "event_updated",
        "asset_created",
        "asset_linked",
      ],
      application_stage: [
        "interested",
        "planned",
        "applied",
        "document_pass",
        "test_or_assignment",
        "first_interview",
        "second_interview",
        "final_interview",
        "offer",
        "rejected",
        "withdrawn",
      ],
      asset_link_usage_type: ["submitted", "reference", "draft", "prep"],
      asset_type: [
        "resume",
        "cover_letter",
        "portfolio",
        "assignment",
        "interview_note",
        "document",
      ],
      company_group: [
        "large_enterprise",
        "mid_sized",
        "startup",
        "public",
        "foreign_company",
        "other",
      ],
      event_status: ["scheduled", "completed", "cancelled"],
      event_type: [
        "deadline",
        "submission",
        "coding_test",
        "assignment",
        "interview",
        "result_expected",
        "custom",
      ],
      notification_type: [
        "deadline_reminder",
        "event_reminder",
        "result_followup",
        "system",
      ],
      result_status: ["pending", "passed", "failed", "cancelled"],
      source_platform: [
        "saramin",
        "jobkorea",
        "wanted",
        "linkedin",
        "company_site",
        "other",
      ],
    },
  },
} as const

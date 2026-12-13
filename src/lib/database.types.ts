export type ObjectiveStatus = 'DRAFT' | 'ASSIGNED' | 'SIGNED' | 'CLOSED'
export type CurrencyCode = 'EUR' | 'COP' | 'MXN' | 'ARS' | 'CLP' | 'DOP' | 'UNIDADES' | 'USD' | 'PERCENT'
export type ThresholdType = 'si_alcanza' | 'adicionalmente' | 'adicionalmente_mayor'
export type ObjectivePlanScope = 'individual' | 'filiale'
export type ObjectiveThresholdCategory = 'QLIK' | 'COINS'

export interface Database {
  public: {
    Tables: {
      Region: {
        Row: { RegionId: number; RegionName: string }
        Insert: { RegionId?: number; RegionName: string }
        Update: { RegionId?: number; RegionName?: string }
        Relationships: []
      }
      Country: {
        Row: { CountryId: number; CountryName: string; RegionId: number; CountryRegion: string | null }
        Insert: { CountryId?: number; CountryName: string; RegionId: number; CountryRegion?: string | null }
        Update: { CountryId?: number; CountryName?: string; RegionId?: number; CountryRegion?: string | null }
        Relationships: [
          { foreignKeyName: 'Country_RegionId_fkey'; columns: ['RegionId']; referencedRelation: 'Region'; referencedColumns: ['RegionId'] }
        ]
      }
      CollaboratorType: {
        Row: { CollaboratorTypeId: number; CollaboratorTypeName: string }
        Insert: { CollaboratorTypeId?: number; CollaboratorTypeName: string }
        Update: { CollaboratorTypeId?: number; CollaboratorTypeName?: string }
        Relationships: []
      }
      Collaborator: {
        Row: {
          CollaboratorId: number
          CollaboratorTypeId: number
          CountryId: number
          CollaboratorName: string
          CollaboratorFullName: string | null
          CollaboratorEmail: string
          CollaboratorActive: boolean
          CuatrimestreIngresso: string | null
          OnboardingDone: boolean
          CollaboratorSalary: number
          CollaboratorSalaryCurrency: CurrencyCode
        }
        Insert: {
          CollaboratorId?: number
          CollaboratorTypeId: number
          CountryId: number
          CollaboratorName: string
          CollaboratorFullName?: string | null
          CollaboratorEmail: string
          CollaboratorActive?: boolean
          CuatrimestreIngresso?: string | null
          OnboardingDone?: boolean
          CollaboratorSalary: number
          CollaboratorSalaryCurrency: CurrencyCode
        }
        Update: {
          CollaboratorId?: number
          CollaboratorTypeId?: number
          CountryId?: number
          CollaboratorName?: string
          CollaboratorFullName?: string | null
          CollaboratorEmail?: string
          CollaboratorActive?: boolean
          CuatrimestreIngresso?: string | null
          OnboardingDone?: boolean
          CollaboratorSalary?: number
          CollaboratorSalaryCurrency?: CurrencyCode
        }
        Relationships: [
          { foreignKeyName: 'Collaborator_CountryId_fkey'; columns: ['CountryId']; referencedRelation: 'Country'; referencedColumns: ['CountryId'] },
          { foreignKeyName: 'Collaborator_CollaboratorTypeId_fkey'; columns: ['CollaboratorTypeId']; referencedRelation: 'CollaboratorType'; referencedColumns: ['CollaboratorTypeId'] }
        ]
      }
      Period: {
        Row: { PeriodId: number; PeriodDescription: string; PeriodYear: number }
        Insert: { PeriodId?: number; PeriodDescription: string; PeriodYear: number }
        Update: { PeriodId?: number; PeriodDescription?: string; PeriodYear?: number }
        Relationships: []
      }
      ObjectiveTemplate: {
        Row: { ObjectiveTemplateId: number; ObjectiveTemplateTitle: string; ObjectiveTemplateBody: string }
        Insert: { ObjectiveTemplateId?: number; ObjectiveTemplateTitle: string; ObjectiveTemplateBody: string }
        Update: { ObjectiveTemplateId?: number; ObjectiveTemplateTitle?: string; ObjectiveTemplateBody?: string }
        Relationships: []
      }
      ObjectivePlan: {
        Row: {
          ObjectivePlanId: number
          PeriodId: number
          ObjectivePlanName: string
          ObjectivePlanSectionTitle: string | null
          ObjectivePlanMetricDescription: string | null
          ObjectiveStatus: ObjectiveStatus
          ObjectivePlanScope: ObjectivePlanScope
          ObjectivePlanRegionLabel: string | null
        }
        Insert: {
          ObjectivePlanId?: number
          PeriodId: number
          ObjectivePlanName: string
          ObjectivePlanSectionTitle?: string | null
          ObjectivePlanMetricDescription?: string | null
          ObjectiveStatus: ObjectiveStatus
          ObjectivePlanScope?: ObjectivePlanScope
          ObjectivePlanRegionLabel?: string | null
        }
        Update: {
          ObjectivePlanId?: number
          PeriodId?: number
          ObjectivePlanName?: string
          ObjectivePlanSectionTitle?: string | null
          ObjectivePlanMetricDescription?: string | null
          ObjectiveStatus?: ObjectiveStatus
          ObjectivePlanScope?: ObjectivePlanScope
          ObjectivePlanRegionLabel?: string | null
        }
        Relationships: [
          { foreignKeyName: 'Objective_PeriodId_fkey'; columns: ['PeriodId']; referencedRelation: 'Period'; referencedColumns: ['PeriodId'] }
        ]
      }
      ObjectivePlanCountry: {
        Row: { ObjectivePlanCountryId: number; ObjectivePlanId: number; CountryId: number; active: boolean; scope: ObjectivePlanScope | null }
        Insert: { ObjectivePlanCountryId?: number; ObjectivePlanId: number; CountryId: number; active?: boolean; scope?: ObjectivePlanScope | null }
        Update: { ObjectivePlanCountryId?: number; ObjectivePlanId?: number; CountryId?: number; active?: boolean; scope?: ObjectivePlanScope | null }
        Relationships: [
          { foreignKeyName: 'ObjectivePlanCountry_ObjectivePlanId_fkey'; columns: ['ObjectivePlanId']; referencedRelation: 'ObjectivePlan'; referencedColumns: ['ObjectivePlanId'] },
          { foreignKeyName: 'ObjectivePlanCountry_CountryId_fkey'; columns: ['CountryId']; referencedRelation: 'Country'; referencedColumns: ['CountryId'] }
        ]
      }
      CollaboratorObjectivePlan: {
        Row: { CollaboratorObjectivePlanId: number; CollaboratorId: number; ObjectivePlanId: number }
        Insert: { CollaboratorObjectivePlanId?: number; CollaboratorId: number; ObjectivePlanId: number }
        Update: { CollaboratorObjectivePlanId?: number; CollaboratorId?: number; ObjectivePlanId?: number }
        Relationships: [
          { foreignKeyName: 'CollaboratorObjectivePlan_CollaboratorId_fkey'; columns: ['CollaboratorId']; referencedRelation: 'Collaborator'; referencedColumns: ['CollaboratorId'] },
          { foreignKeyName: 'CollaboratorObjectivePlan_ObjectivePlanId_fkey'; columns: ['ObjectivePlanId']; referencedRelation: 'ObjectivePlan'; referencedColumns: ['ObjectivePlanId'] }
        ]
      }
      ObjectiveThreshold: {
        Row: {
          ObjectiveThresholdId: number
          ObjectivePlanId: number
          ObjectiveThresholdRevenueValue: number
          ObjectiveThresholdRevenueCurrency: CurrencyCode
          ObjectiveThresholdBonusValue: number
          ObjectiveThresholdBonusCurrency: CurrencyCode
          ObjectiveThresholdType: ThresholdType
          ObjectiveThresholdCategory: ObjectiveThresholdCategory
        }
        Insert: {
          ObjectiveThresholdId?: number
          ObjectivePlanId: number
          ObjectiveThresholdRevenueValue: number
          ObjectiveThresholdRevenueCurrency: CurrencyCode
          ObjectiveThresholdBonusValue: number
          ObjectiveThresholdBonusCurrency: CurrencyCode
          ObjectiveThresholdType: ThresholdType
          ObjectiveThresholdCategory?: ObjectiveThresholdCategory
        }
        Update: {
          ObjectiveThresholdId?: number
          ObjectivePlanId?: number
          ObjectiveThresholdRevenueValue?: number
          ObjectiveThresholdRevenueCurrency?: CurrencyCode
          ObjectiveThresholdBonusValue?: number
          ObjectiveThresholdBonusCurrency?: CurrencyCode
          ObjectiveThresholdType?: ThresholdType
          ObjectiveThresholdCategory?: ObjectiveThresholdCategory
        }
        Relationships: [
          { foreignKeyName: 'ObjectiveThreshold_ObjectivePlanId_fkey'; columns: ['ObjectivePlanId']; referencedRelation: 'ObjectivePlan'; referencedColumns: ['ObjectivePlanId'] }
        ]
      }
      Result: {
        Row: {
          ResultId: number
          ObjectivePlanId: number
          ResultActualValue: number
          ResultDelta: number
          ResultAchievementPct: number
          ResultQlikImageUrl: string | null
          ResultPdfUrl: string | null
        }
        Insert: {
          ResultId?: number
          ObjectivePlanId: number
          ResultActualValue: number
          ResultDelta: number
          ResultAchievementPct: number
          ResultQlikImageUrl?: string | null
          ResultPdfUrl?: string | null
        }
        Update: {
          ResultId?: number
          ObjectivePlanId?: number
          ResultActualValue?: number
          ResultDelta?: number
          ResultAchievementPct?: number
          ResultQlikImageUrl?: string | null
          ResultPdfUrl?: string | null
        }
        Relationships: [
          { foreignKeyName: 'Result_ObjectiveId_fkey'; columns: ['ObjectivePlanId']; referencedRelation: 'ObjectivePlan'; referencedColumns: ['ObjectivePlanId'] }
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      swap_active_filiale_plan: {
        Args: { p_country_id: number; p_new_objective_plan_id: number }
        Returns: void
      }
    }
    Enums: {
      objective_status: ObjectiveStatus
      currency_code: CurrencyCode
      threshold_type: ThresholdType
      objective_plan_scope: ObjectivePlanScope
    }
    CompositeTypes: { [_ in never]: never }
  }
}

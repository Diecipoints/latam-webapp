import { supabase } from './supabase'
import type { ObjectiveStatus, ObjectivePlanScope, CurrencyCode, ThresholdType, ObjectiveThresholdCategory } from './database.types'

// ─── Region ───────────────────────────────────────────────────────────────────

export const regionApi = {
  list: () =>
    supabase.from('Region').select('*').order('RegionName'),

  get: (id: number) =>
    supabase.from('Region').select('*').eq('RegionId', id).single(),

  create: (data: { RegionName: string }) =>
    supabase.from('Region').insert(data).select().single(),

  update: (id: number, data: { RegionName: string }) =>
    supabase.from('Region').update(data).eq('RegionId', id).select().single(),

  delete: async (id: number) => {
    const { count } = await supabase
      .from('Country')
      .select('*', { count: 'exact', head: true })
      .eq('RegionId', id)
    if (count && count > 0)
      return { data: null, error: { message: 'Impossibile eliminare: esistono paesi associati a questa regione.' } }
    return supabase.from('Region').delete().eq('RegionId', id)
  },
}

// ─── Country ──────────────────────────────────────────────────────────────────

export const countryApi = {
  list: (regionId?: number) => {
    let q = supabase.from('Country').select('*, Region(RegionName)').order('CountryName')
    if (regionId) q = q.eq('RegionId', regionId)
    return q
  },

  get: (id: number) =>
    supabase.from('Country').select('*, Region(RegionName)').eq('CountryId', id).single(),

  create: (data: { CountryName: string; RegionId: number }) =>
    supabase.from('Country').insert(data).select().single(),

  update: (id: number, data: { CountryName?: string; RegionId?: number }) =>
    supabase.from('Country').update(data).eq('CountryId', id).select().single(),

  delete: (id: number) =>
    supabase.from('Country').delete().eq('CountryId', id),
}

// ─── CollaboratorType ─────────────────────────────────────────────────────────

export const collaboratorTypeApi = {
  list: () =>
    supabase.from('CollaboratorType').select('*').order('CollaboratorTypeName'),

  get: (id: number) =>
    supabase.from('CollaboratorType').select('*').eq('CollaboratorTypeId', id).single(),

  create: (data: { CollaboratorTypeName: string }) =>
    supabase.from('CollaboratorType').insert(data).select().single(),

  update: (id: number, data: { CollaboratorTypeName: string }) =>
    supabase.from('CollaboratorType').update(data).eq('CollaboratorTypeId', id).select().single(),

  delete: async (id: number) => {
    const { count } = await supabase
      .from('Collaborator')
      .select('*', { count: 'exact', head: true })
      .eq('CollaboratorTypeId', id)
    if (count && count > 0)
      return { data: null, error: { message: 'Impossibile eliminare: il tipo è assegnato a uno o più collaboratori.' } }
    return supabase.from('CollaboratorType').delete().eq('CollaboratorTypeId', id)
  },
}

// ─── Collaborator ─────────────────────────────────────────────────────────────

export const collaboratorApi = {
  list: (filters?: { active?: boolean; countryId?: number; typeId?: number }) => {
    let q = supabase
      .from('Collaborator')
      .select('*, Country(CountryName), CollaboratorType(CollaboratorTypeName)')
      .order('CollaboratorName')
    if (filters?.active !== undefined) q = q.eq('CollaboratorActive', filters.active)
    if (filters?.countryId) q = q.eq('CountryId', filters.countryId)
    if (filters?.typeId) q = q.eq('CollaboratorTypeId', filters.typeId)
    return q
  },

  get: (id: number) =>
    supabase
      .from('Collaborator')
      .select('*, Country(CountryName, RegionId, Region(RegionName)), CollaboratorType(CollaboratorTypeName)')
      .eq('CollaboratorId', id)
      .single(),

  listByIds: async (ids: number[]) => {
    if (!ids.length) return { data: [], error: null }
    return supabase
      .from('Collaborator')
      .select('CollaboratorId, CollaboratorSalary, CollaboratorSalaryCurrency')
      .in('CollaboratorId', ids)
  },

  create: (data: {
    CollaboratorName: string
    CollaboratorFullName?: string | null
    CollaboratorEmail: string
    CollaboratorTypeId: number
    CountryId: number
    CollaboratorActive?: boolean
    CollaboratorSalary: number
    CollaboratorSalaryCurrency: CurrencyCode
  }) => supabase.from('Collaborator').insert({ ...data, CollaboratorActive: data.CollaboratorActive ?? true }).select().single(),

  update: (id: number, data: Partial<{
    CollaboratorName: string
    CollaboratorFullName: string | null
    CollaboratorEmail: string
    CollaboratorTypeId: number
    CountryId: number
    CollaboratorActive: boolean
    CuatrimestreIngresso: string | null
    OnboardingDone: boolean
    CollaboratorSalary: number
    CollaboratorSalaryCurrency: CurrencyCode
  }>) => supabase.from('Collaborator').update(data).eq('CollaboratorId', id).select().single(),

  delete: async (id: number) => {
    const { count } = await supabase
      .from('CollaboratorObjectivePlan')
      .select('*', { count: 'exact', head: true })
      .eq('CollaboratorId', id)
    if (count && count > 0)
      return { data: null, error: { message: 'Impossibile eliminare: il collaboratore è assegnato a uno o più piani obiettivo.' } }
    return supabase.from('Collaborator').delete().eq('CollaboratorId', id)
  },
}

// ─── Period ───────────────────────────────────────────────────────────────────

export const periodApi = {
  list: () =>
    supabase.from('Period').select('*').order('PeriodYear', { ascending: false }),

  get: (id: number) =>
    supabase.from('Period').select('*').eq('PeriodId', id).single(),

  create: (data: { PeriodDescription: string; PeriodYear: number }) =>
    supabase.from('Period').insert(data).select().single(),

  update: (id: number, data: { PeriodDescription?: string; PeriodYear?: number }) =>
    supabase.from('Period').update(data).eq('PeriodId', id).select().single(),

  delete: (id: number) =>
    supabase.from('Period').delete().eq('PeriodId', id),
}

// ─── ObjectiveTemplate ────────────────────────────────────────────────────────

export const objectiveTemplateApi = {
  list: () =>
    supabase.from('ObjectiveTemplate').select('*').order('ObjectiveTemplateTitle'),

  get: (id: number) =>
    supabase.from('ObjectiveTemplate').select('*').eq('ObjectiveTemplateId', id).single(),

  create: (data: { ObjectiveTemplateTitle: string; ObjectiveTemplateBody: string }) =>
    supabase.from('ObjectiveTemplate').insert(data).select().single(),

  update: (id: number, data: { ObjectiveTemplateTitle?: string; ObjectiveTemplateBody?: string }) =>
    supabase.from('ObjectiveTemplate').update(data).eq('ObjectiveTemplateId', id).select().single(),

  delete: (id: number) =>
    supabase.from('ObjectiveTemplate').delete().eq('ObjectiveTemplateId', id),
}

// ─── ObjectivePlan ────────────────────────────────────────────────────────────

interface ObjectiveThresholdInput {
  ObjectiveThresholdRevenueValue: number
  ObjectiveThresholdRevenueCurrency: CurrencyCode
  ObjectiveThresholdBonusValue: number
  ObjectiveThresholdBonusCurrency: CurrencyCode
  ObjectiveThresholdType: ThresholdType
  ObjectiveThresholdCategory: ObjectiveThresholdCategory
}

export const objectivePlanApi = {
  list: async (filters?: { collaboratorId?: number; periodId?: number; status?: ObjectiveStatus; scope?: ObjectivePlanScope }) => {
    let q = supabase
      .from('ObjectivePlan')
      .select('*, Period(PeriodDescription, PeriodYear), ObjectivePlanCountry(CountryId, active, Country(CountryName)), CollaboratorObjectivePlan(CollaboratorId)')
      .order('ObjectivePlanId', { ascending: false })
    if (filters?.collaboratorId) {
      const { data: assigned } = await supabase
        .from('CollaboratorObjectivePlan')
        .select('ObjectivePlanId')
        .eq('CollaboratorId', filters.collaboratorId)
      q = q.in('ObjectivePlanId', (assigned ?? []).map((a) => a.ObjectivePlanId))
    }
    if (filters?.periodId) q = q.eq('PeriodId', filters.periodId)
    if (filters?.status) q = q.eq('ObjectiveStatus', filters.status)
    if (filters?.scope) q = q.eq('ObjectivePlanScope', filters.scope)
    return q
  },

  get: (id: number) =>
    supabase
      .from('ObjectivePlan')
      .select('*, Period(PeriodDescription, PeriodYear), ObjectivePlanCountry(CountryId, Country(CountryName)), ObjectiveThreshold(*), CollaboratorObjectivePlan(CollaboratorId)')
      .eq('ObjectivePlanId', id)
      .single(),

  create: async (data: {
    PeriodId: number
    ObjectivePlanName: string
    ObjectivePlanRegionLabel?: string | null
    ObjectivePlanSectionTitle: string
    ObjectivePlanMetricDescription: string
    ObjectiveStatus: ObjectiveStatus
    ObjectivePlanScope?: ObjectivePlanScope
    CountryIds: number[]
    Thresholds: ObjectiveThresholdInput[]
  }) => {
    const { CountryIds, Thresholds, ...planData } = data
    const { data: plan, error: planError } = await supabase.from('ObjectivePlan').insert(planData).select().single()
    if (planError || !plan) return { data: null, error: planError, stayedInactive: false }

    let hasExistingActiveFiliale = false
    if (planData.ObjectivePlanScope === 'filiale' && CountryIds.length === 1) {
      const { data: existing } = await supabase
        .from('ObjectivePlanCountry')
        .select('ObjectivePlanCountryId')
        .eq('CountryId', CountryIds[0])
        .eq('scope', 'filiale')
        .eq('active', true)
        .maybeSingle()
      hasExistingActiveFiliale = !!existing
    }

    const shouldSwap = hasExistingActiveFiliale && planData.ObjectiveStatus !== 'DRAFT'

    const [{ error: countryError }, { error: thresholdError }] = await Promise.all([
      supabase.from('ObjectivePlanCountry').insert(CountryIds.map((CountryId) => ({
        ObjectivePlanId: plan.ObjectivePlanId,
        CountryId,
        ...(hasExistingActiveFiliale ? { active: false } : {}),
      }))),
      supabase.from('ObjectiveThreshold').insert(Thresholds.map((t) => ({ ObjectivePlanId: plan.ObjectivePlanId, ...t }))),
    ])
    if (countryError || thresholdError) return { data: null, error: countryError ?? thresholdError, stayedInactive: false }

    if (shouldSwap) {
      const { error: swapError } = await supabase.rpc('swap_active_filiale_plan', {
        p_country_id: CountryIds[0],
        p_new_objective_plan_id: plan.ObjectivePlanId,
      })
      if (swapError) return { data: null, error: swapError, stayedInactive: false }
    }

    return { data: plan, error: null, stayedInactive: hasExistingActiveFiliale && !shouldSwap }
  },

  update: async (id: number, data: Partial<{
    PeriodId: number
    ObjectivePlanName: string
    ObjectivePlanRegionLabel: string | null
    ObjectivePlanSectionTitle: string
    ObjectivePlanMetricDescription: string
    ObjectiveStatus: ObjectiveStatus
    ObjectivePlanScope?: ObjectivePlanScope
    CountryIds: number[]
    Thresholds: ObjectiveThresholdInput[]
  }>) => {
    const { CountryIds, Thresholds, ...planData } = data
    const { data: plan, error: planError } = await supabase.from('ObjectivePlan').update(planData).eq('ObjectivePlanId', id).select().single()
    if (planError) return { data: null, error: planError }

    if (CountryIds) {
      const { data: existingRows } = await supabase
        .from('ObjectivePlanCountry')
        .select('CountryId, active')
        .eq('ObjectivePlanId', id)
      const activeByCountry = new Map((existingRows ?? []).map((r) => [r.CountryId, r.active]))

      await supabase.from('ObjectivePlanCountry').delete().eq('ObjectivePlanId', id)
      if (CountryIds.length) {
        const { error } = await supabase.from('ObjectivePlanCountry').insert(CountryIds.map((CountryId) => ({
          ObjectivePlanId: id,
          CountryId,
          ...(activeByCountry.has(CountryId) ? { active: activeByCountry.get(CountryId) } : {}),
        })))
        if (error) return { data: null, error }
      }
    }
    if (Thresholds) {
      await supabase.from('ObjectiveThreshold').delete().eq('ObjectivePlanId', id)
      if (Thresholds.length) {
        const { error } = await supabase.from('ObjectiveThreshold').insert(Thresholds.map((t) => ({ ObjectivePlanId: id, ...t })))
        if (error) return { data: null, error }
      }
    }
    return { data: plan, error: null }
  },

  delete: async (id: number) => {
    const { data: plan } = await supabase
      .from('ObjectivePlan')
      .select('ObjectiveStatus')
      .eq('ObjectivePlanId', id)
      .single()
    if (plan?.ObjectiveStatus === 'CLOSED')
      return { data: null, error: { message: 'Impossibile eliminare: il piano è chiuso e fa parte dello storico dei premi pagati.' } }

    const { count } = await supabase
      .from('Result')
      .select('*', { count: 'exact', head: true })
      .eq('ObjectivePlanId', id)
    if (count && count > 0)
      return { data: null, error: { message: 'Impossibile eliminare: esistono risultati associati a questo piano obiettivo.' } }

    const { data: links } = await supabase
      .from('CollaboratorObjectivePlan')
      .select('Collaborator(CollaboratorName)')
      .eq('ObjectivePlanId', id)
    if (links && links.length > 0) {
      const names = links
        .map((l) => (l.Collaborator as { CollaboratorName?: string } | null)?.CollaboratorName)
        .filter((n): n is string => !!n)
        .join(', ')
      return { data: null, error: { message: `Impossibile eliminare: il piano è ancora assegnato a: ${names}. Rimuovi prima l'assegnazione dai singoli collaboratori.` } }
    }

    await supabase.from('ObjectiveThreshold').delete().eq('ObjectivePlanId', id)
    await supabase.from('ObjectivePlanCountry').delete().eq('ObjectivePlanId', id)
    return supabase.from('ObjectivePlan').delete().eq('ObjectivePlanId', id)
  },

  reactivateFiliale: (countryId: number, objectivePlanId: number) =>
    supabase.rpc('swap_active_filiale_plan', { p_country_id: countryId, p_new_objective_plan_id: objectivePlanId }),
}

// ─── CollaboratorObjectivePlan ─────────────────────────────────────────────────

export const collaboratorObjectivePlanApi = {
  listByCollaborator: (collaboratorId: number) =>
    supabase
      .from('CollaboratorObjectivePlan')
      .select('*, ObjectivePlan(ObjectivePlanId, ObjectivePlanName, ObjectiveStatus, PeriodId, Period(PeriodDescription, PeriodYear), ObjectivePlanCountry(CountryId, Country(CountryName)), ObjectiveThreshold(*))')
      .eq('CollaboratorId', collaboratorId),

  assign: (collaboratorId: number, objectivePlanId: number) =>
    supabase.from('CollaboratorObjectivePlan').insert({ CollaboratorId: collaboratorId, ObjectivePlanId: objectivePlanId }).select().single(),

  remove: async (collaboratorObjectivePlanId: number) => {
    const { data: link, error: linkError } = await supabase
      .from('CollaboratorObjectivePlan')
      .select('ObjectivePlan(ObjectiveStatus)')
      .eq('CollaboratorObjectivePlanId', collaboratorObjectivePlanId)
      .single()
    if (linkError) return { data: null, error: linkError }
    const status = (link?.ObjectivePlan as { ObjectiveStatus?: ObjectiveStatus } | null)?.ObjectiveStatus
    if (status === 'CLOSED')
      return { data: null, error: { message: 'Impossibile rimuovere: il piano è chiuso e fa parte dello storico dei premi pagati.' } }
    return supabase.from('CollaboratorObjectivePlan').delete().eq('CollaboratorObjectivePlanId', collaboratorObjectivePlanId)
  },
}

// ─── Result ───────────────────────────────────────────────────────────────────

export const resultApi = {
  list: (objectivePlanId: number) =>
    supabase.from('Result').select('*').eq('ObjectivePlanId', objectivePlanId).order('ResultId'),

  get: (id: number) =>
    supabase.from('Result').select('*').eq('ResultId', id).single(),

  create: (data: {
    ObjectivePlanId: number
    ResultActualValue: number
    ResultDelta: number
    ResultAchievementPct: number
    ResultQlikImageUrl?: string | null
    ResultPdfUrl?: string | null
  }) => supabase.from('Result').insert(data).select().single(),

  update: (id: number, data: Partial<{
    ResultActualValue: number
    ResultDelta: number
    ResultAchievementPct: number
    ResultQlikImageUrl: string | null
    ResultPdfUrl: string | null
  }>) => supabase.from('Result').update(data).eq('ResultId', id).select().single(),

  delete: (id: number) =>
    supabase.from('Result').delete().eq('ResultId', id),
}

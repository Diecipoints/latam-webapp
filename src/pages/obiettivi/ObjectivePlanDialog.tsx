import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, Controller, useFieldArray, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'

import { objectivePlanApi, collaboratorApi } from '@/lib/api'
import { ObjectivePlanSchema, type ObjectivePlanFormValues } from '@/lib/schemas'
import type { Database, ObjectiveStatus, ObjectivePlanScope, CurrencyCode } from '@/lib/database.types'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'

export type Period = Database['public']['Tables']['Period']['Row']
export type Country = Database['public']['Tables']['Country']['Row']
export type ObjectivePlan = Database['public']['Tables']['ObjectivePlan']['Row'] & {
  Period?: { PeriodDescription: string; PeriodYear: number } | null
  ObjectivePlanCountry?: { CountryId: number; active?: boolean; Country?: { CountryName: string } | null }[]
  CollaboratorObjectivePlan?: { CollaboratorId: number }[]
  ObjectiveThreshold?: Database['public']['Tables']['ObjectiveThreshold']['Row'][]
}

export const STATUS_LABELS: Record<ObjectiveStatus, string> = {
  DRAFT: 'Bozza', ASSIGNED: 'Assegnato', SIGNED: 'Firmato', CLOSED: 'Chiuso',
}

const BONUS_CURRENCIES = ['EUR', 'COP', 'MXN', 'ARS', 'CLP', 'DOP', 'USD'] as const
const REVENUE_CURRENCIES = ['EUR', 'COP', 'MXN', 'ARS', 'CLP', 'DOP', 'UNIDADES'] as const
const NONE_REGION = '__none__'

export const THRESHOLD_TYPE_LABELS = {
  si_alcanza: 'Si alcanza',
  adicionalmente: 'Adicionalmente',
  adicionalmente_mayor: 'Adicionalmente (>)',
}

export function StatusPill({ status }: { status: ObjectiveStatus }) {
  const cls: Record<ObjectiveStatus, string> = {
    DRAFT: 'bg-gray-100 text-gray-600',
    ASSIGNED: 'bg-blue-100 text-blue-700',
    SIGNED: 'bg-green-100 text-green-700',
    CLOSED: 'bg-slate-100 text-slate-600',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}

const emptyQlikThreshold = {
  ObjectiveThresholdCategory: 'QLIK' as const,
  ObjectiveThresholdRevenueValue: 0,
  ObjectiveThresholdRevenueCurrency: 'EUR' as const,
  ObjectiveThresholdBonusValue: 0,
  ObjectiveThresholdBonusCurrency: 'EUR' as const,
  ObjectiveThresholdType: 'si_alcanza' as const,
}

const emptyCoinsThreshold = {
  ObjectiveThresholdCategory: 'COINS' as const,
  ObjectiveThresholdRevenueValue: 0,
  ObjectiveThresholdRevenueCurrency: 'PERCENT' as const,
  ObjectiveThresholdBonusValue: 0,
  ObjectiveThresholdBonusCurrency: 'EUR' as const,
  ObjectiveThresholdType: 'si_alcanza' as const,
}

const DEFAULT_QLIK_ROWS = 3
const MAX_THRESHOLD_ROWS = 3

function monthsForPeriod(description: string | undefined): number | null {
  const d = description?.trim().toUpperCase() ?? ''
  if (d.startsWith('Q')) return 4
  if (d.startsWith('H')) return 6
  return null
}

export interface ObjectivePlanDialogProps {
  open: boolean; item: ObjectivePlan | null; periods: Period[]; countries: Country[]
  onClose: () => void; onSuccess: () => void
  scope?: ObjectivePlanScope; lockedCountryId?: number
  duplicateFrom?: ObjectivePlan | null
}

export function ObjectivePlanDialog({ open, item, periods, countries, onClose, onSuccess, scope = 'individual', lockedCountryId, duplicateFrom }: ObjectivePlanDialogProps) {
  const manuallyEditedRef = useRef(false)
  const [assignedCollaborators, setAssignedCollaborators] = useState<{ CollaboratorId: number; CollaboratorSalary: number; CollaboratorSalaryCurrency: CurrencyCode }[]>([])
  const { register, handleSubmit, reset, control, setValue, formState: { errors, isSubmitting } } = useForm<ObjectivePlanFormValues>({
    resolver: zodResolver(ObjectivePlanSchema),
    defaultValues: {
      PeriodId: undefined as unknown as number,
      CountryIds: [],
      ObjectivePlanName: '',
      ObjectivePlanRegionLabel: '',
      ObjectivePlanSectionTitle: '',
      ObjectivePlanMetricDescription: '',
      ObjectiveStatus: 'DRAFT',
      ObjectivePlanScope: scope,
      ThresholdsQlik: [],
      ThresholdsCoins: [],
    },
  })

  const { fields: qlikFields, append: appendQlik, remove: removeQlik, replace: replaceQlik } = useFieldArray({ control, name: 'ThresholdsQlik' })
  const { fields: coinsFields, append: appendCoins, remove: removeCoins, replace: replaceCoins } = useFieldArray({ control, name: 'ThresholdsCoins' })
  const watchedCountryIds = useWatch({ control, name: 'CountryIds' })
  const watchedPeriodId = useWatch({ control, name: 'PeriodId' })
  const watchedThresholdsQlik = useWatch({ control, name: 'ThresholdsQlik' })
  const watchedThresholdsCoins = useWatch({ control, name: 'ThresholdsCoins' })

  const regionOptions = useMemo(
    () => Array.from(new Set(
      countries.map((c) => c.CountryRegion?.trim()).filter((r): r is string => !!r)
    )).sort(),
    [countries]
  )

  useEffect(() => {
    if (!open) return
    const source = item ?? duplicateFrom ?? null
    manuallyEditedRef.current = !!source
    reset({
      PeriodId: source?.PeriodId ?? (undefined as unknown as number),
      CountryIds: lockedCountryId ? [lockedCountryId] : (source?.ObjectivePlanCountry?.map((c) => c.CountryId) ?? []),
      ObjectivePlanName: source?.ObjectivePlanName ?? '',
      ObjectivePlanRegionLabel: source?.ObjectivePlanRegionLabel ?? '',
      ObjectivePlanSectionTitle: source?.ObjectivePlanSectionTitle ?? '',
      ObjectivePlanMetricDescription: source?.ObjectivePlanMetricDescription ?? '',
      ObjectiveStatus: item ? item.ObjectiveStatus : 'DRAFT',
      ObjectivePlanScope: scope,
      ThresholdsQlik: Array.from({ length: DEFAULT_QLIK_ROWS }, () => ({ ...emptyQlikThreshold })),
      ThresholdsCoins: [],
    })

    setAssignedCollaborators([])
    if (!item) return
    const ids = item.CollaboratorObjectivePlan?.map((c) => c.CollaboratorId) ?? []
    collaboratorApi.listByIds(ids).then(({ data, error }) => {
      if (error) return
      setAssignedCollaborators((data ?? []) as typeof assignedCollaborators)
    })

    if (!source) return
    objectivePlanApi.get(source.ObjectivePlanId).then(({ data, error }) => {
      if (error) { toast.error(error.message); return }
      const all = (data as ObjectivePlan | null)?.ObjectiveThreshold ?? []
      const loadedQlik = all
        .filter((t) => (t.ObjectiveThresholdCategory ?? 'QLIK') === 'QLIK')
        .map((t) => ({
          ObjectiveThresholdCategory: 'QLIK' as const,
          ObjectiveThresholdRevenueValue: t.ObjectiveThresholdRevenueValue,
          ObjectiveThresholdRevenueCurrency: t.ObjectiveThresholdRevenueCurrency as Exclude<CurrencyCode, 'USD' | 'PERCENT'>,
          ObjectiveThresholdBonusValue: t.ObjectiveThresholdBonusValue,
          ObjectiveThresholdBonusCurrency: t.ObjectiveThresholdBonusCurrency as Exclude<CurrencyCode, 'UNIDADES' | 'PERCENT'>,
          ObjectiveThresholdType: t.ObjectiveThresholdType,
        }))
      const loadedCoins = all
        .filter((t) => t.ObjectiveThresholdCategory === 'COINS')
        .map((t) => ({
          ObjectiveThresholdCategory: 'COINS' as const,
          ObjectiveThresholdRevenueValue: t.ObjectiveThresholdRevenueValue,
          ObjectiveThresholdRevenueCurrency: 'PERCENT' as const,
          ObjectiveThresholdBonusValue: t.ObjectiveThresholdBonusValue,
          ObjectiveThresholdBonusCurrency: t.ObjectiveThresholdBonusCurrency as Exclude<CurrencyCode, 'UNIDADES' | 'PERCENT'>,
          ObjectiveThresholdType: t.ObjectiveThresholdType,
        }))
      replaceQlik(loadedQlik.length ? loadedQlik : Array.from({ length: DEFAULT_QLIK_ROWS }, () => ({ ...emptyQlikThreshold })))
      replaceCoins(loadedCoins)
    })
  }, [open, item, duplicateFrom, reset, replaceQlik, replaceCoins, scope, lockedCountryId])

  const selectedPeriodDescription = periods.find((p) => p.PeriodId === watchedPeriodId)?.PeriodDescription
  const premioWarning = useMemo(() => {
    if (!watchedThresholdsCoins?.length || !assignedCollaborators.length) return null
    const months = monthsForPeriod(selectedPeriodDescription)
    if (!months) return null
    const sumPremi = [...(watchedThresholdsQlik ?? []), ...(watchedThresholdsCoins ?? [])]
      .reduce((sum, t) => sum + (Number(t.ObjectiveThresholdBonusValue) || 0), 0)
    const allMismatch = assignedCollaborators.every((c) => {
      const expected = c.CollaboratorSalary * 0.4 * months
      return Math.abs(sumPremi - expected) > 0.01
    })
    return allMismatch ? 'La somma dei premi non coincide con il premio bruto previsto' : null
  }, [watchedThresholdsQlik, watchedThresholdsCoins, assignedCollaborators, selectedPeriodDescription])

  useEffect(() => {
    if (!open || manuallyEditedRef.current) return
    const generated = countries
      .filter((c) => watchedCountryIds?.includes(c.CountryId))
      .map((c) => c.CountryName)
      .join(' + ')
    setValue('ObjectivePlanName', generated)
  }, [watchedCountryIds, countries, open, setValue])

  async function onSubmit(values: ObjectivePlanFormValues) {
    const { ThresholdsQlik, ThresholdsCoins, ...rest } = values
    const payload = {
      ...rest,
      ObjectivePlanRegionLabel: values.ObjectivePlanRegionLabel?.trim() || null,
      Thresholds: [...ThresholdsQlik, ...ThresholdsCoins],
    }
    if (item) {
      const { error } = await objectivePlanApi.update(item.ObjectivePlanId, payload)
      if (error) { toast.error(error.message); return }
      toast.success('Obiettivo aggiornato')
    } else {
      const { error, stayedInactive } = await objectivePlanApi.create(payload)
      if (error) { toast.error(error.message); return }
      toast.success(stayedInactive
        ? 'Piano creato come bozza — resta INATTIVO: il piano già attivo per questo country non è stato sostituito'
        : 'Obiettivo creato')
    }
    onSuccess(); onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{item ? 'Modifica Obiettivo' : duplicateFrom ? 'Duplica Obiettivo' : 'Nuovo Obiettivo'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Periodo</Label>
            <Controller control={control} name="PeriodId" render={({ field }) => (
              <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value?.toString()}>
                <SelectTrigger><SelectValue placeholder="Seleziona periodo" /></SelectTrigger>
                <SelectContent>{periods.map((p) => <SelectItem key={p.PeriodId} value={p.PeriodId.toString()}>{p.PeriodDescription}</SelectItem>)}</SelectContent>
              </Select>
            )} />
            {errors.PeriodId && <p className="text-sm text-destructive">{errors.PeriodId.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Paesi coperti</Label>
            {lockedCountryId ? (
              <p className="text-sm text-gray-700 rounded-lg border border-gray-200 px-3 py-2 bg-gray-50">
                {countries.find((c) => c.CountryId === lockedCountryId)?.CountryName ?? '—'}
              </p>
            ) : (
              <Controller control={control} name="CountryIds" render={({ field }) => (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-200 p-2 space-y-1">
                  {countries.map((c) => {
                    const checked = field.value?.includes(c.CountryId) ?? false
                    return (
                      <label key={c.CountryId} className="flex items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-gray-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...(field.value ?? []), c.CountryId]
                              : (field.value ?? []).filter((id) => id !== c.CountryId)
                            field.onChange(next)
                          }}
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        {c.CountryName}
                      </label>
                    )
                  })}
                </div>
              )} />
            )}
            {errors.CountryIds && <p className="text-sm text-destructive">{errors.CountryIds.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ObjectivePlanName">Nome piano</Label>
            <Input id="ObjectivePlanName" {...register('ObjectivePlanName', { onChange: () => { manuallyEditedRef.current = true } })} />
            {errors.ObjectivePlanName && <p className="text-sm text-destructive">{errors.ObjectivePlanName.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Regione</Label>
            <Controller control={control} name="ObjectivePlanRegionLabel" render={({ field }) => (
              <Select onValueChange={(v) => field.onChange(v === NONE_REGION ? '' : v)} value={field.value || NONE_REGION}>
                <SelectTrigger><SelectValue placeholder="Seleziona regione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_REGION}>Nessuna regione</SelectItem>
                  {regionOptions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
            {errors.ObjectivePlanRegionLabel && <p className="text-sm text-destructive">{errors.ObjectivePlanRegionLabel.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ObjectivePlanSectionTitle">Titolo sezione</Label>
            <Input id="ObjectivePlanSectionTitle" placeholder="es. FACTURACION KEY ACCOUNTS" {...register('ObjectivePlanSectionTitle')} />
            {errors.ObjectivePlanSectionTitle && <p className="text-sm text-destructive">{errors.ObjectivePlanSectionTitle.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ObjectivePlanMetricDescription">Descrizione metrica</Label>
            <Input id="ObjectivePlanMetricDescription" placeholder="es. la facturación neta a cuentas corporativas" {...register('ObjectivePlanMetricDescription')} />
            {errors.ObjectivePlanMetricDescription && <p className="text-sm text-destructive">{errors.ObjectivePlanMetricDescription.message}</p>}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Soglie fatturato (Qlik)</Label>
              <Button
                type="button" variant="outline" size="sm"
                disabled={qlikFields.length >= MAX_THRESHOLD_ROWS}
                onClick={() => appendQlik({ ...emptyQlikThreshold })}
              >
                <Plus className="h-4 w-4" /> Aggiungi soglia
              </Button>
            </div>
            {errors.ThresholdsQlik?.message && <p className="text-sm text-destructive">{errors.ThresholdsQlik.message}</p>}
            <div className="space-y-3">
              {qlikFields.map((field, i) => (
                <div key={field.id} className="rounded-lg border border-gray-200 p-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Fatturato soglia</Label>
                      <div className="flex gap-1.5">
                        <Input type="number" step="any" {...register(`ThresholdsQlik.${i}.ObjectiveThresholdRevenueValue`, { valueAsNumber: true })} />
                        <Controller control={control} name={`ThresholdsQlik.${i}.ObjectiveThresholdRevenueCurrency`} render={({ field: f }) => (
                          <Select onValueChange={f.onChange} value={f.value}>
                            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                            <SelectContent>{REVENUE_CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                          </Select>
                        )} />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Premio</Label>
                      <div className="flex gap-1.5">
                        <Input type="number" step="any" {...register(`ThresholdsQlik.${i}.ObjectiveThresholdBonusValue`, { valueAsNumber: true })} />
                        <Controller control={control} name={`ThresholdsQlik.${i}.ObjectiveThresholdBonusCurrency`} render={({ field: f }) => (
                          <Select onValueChange={f.onChange} value={f.value}>
                            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                            <SelectContent>{BONUS_CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                          </Select>
                        )} />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs">Tipo</Label>
                      <Controller control={control} name={`ThresholdsQlik.${i}.ObjectiveThresholdType`} render={({ field: f }) => (
                        <Select onValueChange={f.onChange} value={f.value}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="si_alcanza">{THRESHOLD_TYPE_LABELS.si_alcanza}</SelectItem>
                            <SelectItem value="adicionalmente">{THRESHOLD_TYPE_LABELS.adicionalmente}</SelectItem>
                            <SelectItem value="adicionalmente_mayor">{THRESHOLD_TYPE_LABELS.adicionalmente_mayor}</SelectItem>
                          </SelectContent>
                        </Select>
                      )} />
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeQlik(i)} className="text-red-400 hover:text-red-600 hover:bg-red-50">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Soglie Coins (%)</Label>
              <Button
                type="button" variant="outline" size="sm"
                disabled={coinsFields.length >= MAX_THRESHOLD_ROWS}
                onClick={() => appendCoins({ ...emptyCoinsThreshold })}
              >
                <Plus className="h-4 w-4" /> Aggiungi soglia
              </Button>
            </div>
            {errors.ThresholdsCoins?.message && <p className="text-sm text-destructive">{errors.ThresholdsCoins.message}</p>}
            <div className="space-y-3">
              {coinsFields.map((field, i) => (
                <div key={field.id} className="rounded-lg border border-gray-200 p-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Traguardo</Label>
                      <div className="flex items-center gap-1.5">
                        <Input type="number" step="any" min={0} max={100} {...register(`ThresholdsCoins.${i}.ObjectiveThresholdRevenueValue`, { valueAsNumber: true })} />
                        <span className="text-sm text-gray-500 w-6">%</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Premio</Label>
                      <div className="flex gap-1.5">
                        <Input type="number" step="any" {...register(`ThresholdsCoins.${i}.ObjectiveThresholdBonusValue`, { valueAsNumber: true })} />
                        <Controller control={control} name={`ThresholdsCoins.${i}.ObjectiveThresholdBonusCurrency`} render={({ field: f }) => (
                          <Select onValueChange={f.onChange} value={f.value}>
                            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                            <SelectContent>{BONUS_CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                          </Select>
                        )} />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs">Tipo</Label>
                      <Controller control={control} name={`ThresholdsCoins.${i}.ObjectiveThresholdType`} render={({ field: f }) => (
                        <Select onValueChange={f.onChange} value={f.value}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="si_alcanza">{THRESHOLD_TYPE_LABELS.si_alcanza}</SelectItem>
                            <SelectItem value="adicionalmente">{THRESHOLD_TYPE_LABELS.adicionalmente}</SelectItem>
                            <SelectItem value="adicionalmente_mayor">{THRESHOLD_TYPE_LABELS.adicionalmente_mayor}</SelectItem>
                          </SelectContent>
                        </Select>
                      )} />
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeCoins(i)} className="text-red-400 hover:text-red-600 hover:bg-red-50">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {premioWarning && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {premioWarning}
            </p>
          )}

          <div className="space-y-1.5">
            <Label>Stato</Label>
            <Controller control={control} name="ObjectiveStatus" render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{(Object.keys(STATUS_LABELS) as ObjectiveStatus[]).map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Annulla</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Salvataggio...' : 'Salva'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

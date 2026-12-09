import React from 'react'
import { Input, Label } from '@/components/ui'
import { quantityLabel } from '@/lib/format'
import {
  SHELF_DAY_PRESETS,
  addDaysISO,
  goodUntilPhrase,
  todayISO,
} from '@/lib/catches'

/*
  Campos de uma pesca: dia, quanto pescou e por quantos dias fica boa.
  Atalhos grandes (Hoje/Ontem, 1/2/3/5/7 dias) para quem usa o celular no cais.
*/

export function emptyCatch() {
  return { caught_on: todayISO(), quantity: '', shelf_days: 2 }
}

export function catchError(value) {
  const today = todayISO()
  const quantity = Number(value.quantity)
  const days = Number(value.shelf_days)

  if (!value.caught_on) return 'Informe o dia da pesca.'
  if (value.caught_on > today) return 'O dia da pesca não pode ser no futuro.'
  if (!Number.isInteger(quantity) || quantity < 1) {
    return 'Informe quanto pescou (número inteiro).'
  }
  if (!Number.isInteger(days) || days < 1 || days > 180) {
    return 'Diga por quantos dias a pesca fica boa (de 1 a 180).'
  }
  if (addDaysISO(value.caught_on, days) < today) {
    return 'Com essa validade a pesca já passou do ponto. Confira o dia e os dias.'
  }
  return ''
}

function Chip({ selected, onClick, children, label }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      className={`quex-press min-h-11 min-w-11 rounded-[10px] border px-3.5 text-[0.9375rem] font-semibold ${
        selected
          ? 'border-navy-500 bg-navy-50 text-brand ring-2 ring-navy-500/30'
          : 'border-line bg-surface text-ink-muted hover:border-navy-300'
      }`}
    >
      {children}
    </button>
  )
}

export default function CatchFields({ value, onChange, unit = 'kg', idPrefix = 'pesca' }) {
  const today = todayISO()
  const yesterday = addDaysISO(today, -1)
  const set = (key, next) => onChange({ ...value, [key]: next })
  const days = Number(value.shelf_days)
  const isPresetDay = SHELF_DAY_PRESETS.includes(days)
  const goodUntil =
    value.caught_on && Number.isInteger(days) && days > 0
      ? addDaysISO(value.caught_on, days)
      : null

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="text-[0.9375rem] font-medium text-ink">Dia da pesca</legend>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Chip selected={value.caught_on === today} onClick={() => set('caught_on', today)}>
            Hoje
          </Chip>
          <Chip selected={value.caught_on === yesterday} onClick={() => set('caught_on', yesterday)}>
            Ontem
          </Chip>
          <label className="sr-only" htmlFor={`${idPrefix}-dia`}>Outro dia</label>
          <Input
            id={`${idPrefix}-dia`}
            type="date"
            max={today}
            value={value.caught_on}
            onChange={event => set('caught_on', event.target.value)}
            className="w-auto min-w-[10.5rem]"
          />
        </div>
      </fieldset>

      <div>
        <Label htmlFor={`${idPrefix}-quantidade`}>
          Quanto pescou? {quantityLabel(unit).replace('Quantidade ', '')}
        </Label>
        <Input
          id={`${idPrefix}-quantidade`}
          className="mt-1.5 max-w-[12rem]"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          placeholder="Ex.: 10"
          value={value.quantity}
          onChange={event => set('quantity', event.target.value)}
        />
      </div>

      <fieldset>
        <legend className="text-[0.9375rem] font-medium text-ink">
          Fica boa por quantos dias?
        </legend>
        <p className="mt-0.5 text-sm text-gray-600">
          Conte a partir do dia da pesca. Congelado dura mais: use o campo ao lado.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {SHELF_DAY_PRESETS.map(option => (
            <Chip
              key={option}
              selected={days === option}
              onClick={() => set('shelf_days', option)}
              label={`${option} ${option === 1 ? 'dia' : 'dias'}`}
            >
              {option}
            </Chip>
          ))}
          <label className="sr-only" htmlFor={`${idPrefix}-dias`}>Outro número de dias</label>
          <Input
            id={`${idPrefix}-dias`}
            type="number"
            inputMode="numeric"
            min="1"
            max="180"
            step="1"
            placeholder="Outro"
            value={isPresetDay ? '' : value.shelf_days}
            onChange={event => set('shelf_days', event.target.value)}
            className="w-28"
          />
        </div>
        {goodUntil && (
          <p className="mt-2 text-[0.9375rem] font-medium text-brand" aria-live="polite">
            {goodUntilPhrase(goodUntil, today)}. Depois disso sai do anúncio sozinha.
          </p>
        )}
      </fieldset>
    </div>
  )
}

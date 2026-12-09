import React, { useState } from 'react'
import {
  Navigate,
  useNavigate,
} from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Loader2,
  Phone,
  Store,
  User,
  UserCheck,
} from 'lucide-react'
import AddressFields from '@/components/AddressFields'
import PolicyConsent, { POLICY_CONSENT_ERROR } from '@/components/PolicyConsent'
import AuthLayout from '@/components/AuthLayout'
import SignupsClosed from '@/components/SignupsClosed'
import { SIGNUPS_OPEN } from '@/lib/launch'
import DeliverySetupFields from '@/components/DeliverySetupFields'
import VerifiedDocumentField from '@/components/VerifiedDocumentField'
import {
  Button,
  Input,
  Label,
} from '@/components/ui'
import { useAuth } from '@/lib/AuthContext'
import {
  removerMascara,
  validarCPF,
} from '@/lib/validation/cpf'
import { validarCNPJ } from '@/lib/validation/cnpj'
import { onlyCepDigits } from '@/lib/viacep'
import {
  validateBirthDate,
  validatePersonName,
} from '@/lib/validation/profile'

export default function CompleteProfile() {
  const navigate = useNavigate()

  const {
    user,
    needsProfile,
    completeProfile,
    logout,
  } = useAuth()

  const [invited, setInvited] = useState(SIGNUPS_OPEN)
  const [role, setRole] = useState('buyer')

  const [form, setForm] = useState({
    name: '',
    birth_date: '',
    cpf: '',
    cpf_cnpj: '',
    phone: '',
    business_name: '',
    entrega_disponivel: false,
    valor_por_km: '',
    cep: '',
    numero: '',
    complemento: '',
    cidade: '',
    uf: '',
    rua: '',
    bairro: '',
  })

  const [documentState, setDocumentState] = useState(null)
  const [cepValid, setCepValid] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [acceptPolicies, setAcceptPolicies] = useState(false)

  const isSeller = role === 'seller'
  const currentCpf = removerMascara(
    isSeller ? form.cpf_cnpj : form.cpf
  )
  const requiresPersonalName =
    !isSeller || currentCpf.length === 11

  const set = (key, value) =>
    setForm(current => ({
      ...current,
      [key]: value,
    }))

  const setAddress = address =>
    setForm(current => ({
      ...current,
      ...address,
    }))

  const handleRole = nextRole => {
    setRole(nextRole)
    setDocumentState(null)
    setError('')
    setForm(current => ({
      ...current,
      cpf: '',
      cpf_cnpj: '',
      business_name: '',
      entrega_disponivel:
        nextRole === 'seller'
          ? current.entrega_disponivel
          : false,
      valor_por_km:
        nextRole === 'seller'
          ? current.valor_por_km
          : '',
    }))
  }

  const handleDocumentState = state => {
    setDocumentState(state)

    if (
      state?.kind === 'cnpj' &&
      state?.trade_name
    ) {
      setForm(current => ({
        ...current,
        business_name:
          current.business_name ||
          state.trade_name,
      }))
    }
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  if (!needsProfile) {
    return <Navigate to="/login" replace />
  }

  if (!invited) {
    return (
      <SignupsClosed
        onInvite={() => setInvited(true)}
        onLeave={logout}
      />
    )
  }

  const validate = () => {
    if (isSeller) {
      const document = removerMascara(form.cpf_cnpj)

      if (
        document.length === 11 &&
        !validarCPF(document)
      ) {
        return 'CPF inválido. Confere os números.'
      }

      if (
        document.length === 14 &&
        !validarCNPJ(document)
      ) {
        return 'CNPJ inválido. Confere os números.'
      }

      if (![11, 14].includes(document.length)) {
        return 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).'
      }
    } else if (!validarCPF(form.cpf)) {
      return 'CPF inválido. Confere os números.'
    }

    const birthDateError = validateBirthDate(form.birth_date)
    if (birthDateError) return birthDateError

    if (requiresPersonalName) {
      const nameError = validatePersonName(form.name)
      if (nameError) return nameError
    }

    if (!documentState) {
      return 'Aguarde a validação do CPF/CNPJ.'
    }

    if (documentState.error) {
      return (
        documentState.message ||
        'CPF/CNPJ inválido ou não encontrado na base da Receita Federal.'
      )
    }

    if (
      isSeller &&
      documentState.kind === 'cnpj' &&
      !form.business_name.trim()
    ) {
      return 'Informe o nome fantasia.'
    }

    if (
      isSeller &&
      form.entrega_disponivel &&
      (
        !Number.isFinite(Number(form.valor_por_km)) ||
        Number(form.valor_por_km) <= 0
      )
    ) {
      return 'Informe um valor por Km maior que zero.'
    }

    if (removerMascara(form.phone).length < 10) {
      return 'Informe um telefone válido com DDD.'
    }

    if (onlyCepDigits(form.cep).length !== 8) {
      return 'Informe um CEP válido com 8 dígitos.'
    }

    if (!cepValid) {
      return 'Aguarde a validação do CEP ou confira os números.'
    }

    if (!form.numero.trim()) {
      return 'Informe o número do endereço.'
    }

    if (!form.rua.trim()) {
      return 'Informe a rua do endereço.'
    }

    if (!form.bairro.trim()) {
      return 'Informe o bairro do endereço.'
    }

    if (!form.cidade || !form.uf) {
      return 'Não foi possível confirmar cidade e UF pelo CEP.'
    }

    return ''
  }

  const submit = async event => {
    event.preventDefault()

    const problem = validate()

    if (problem) {
      return setError(problem)
    }

    if (!acceptPolicies) {
      return setError(POLICY_CONSENT_ERROR)
    }

    setError('')
    setLoading(true)

    try {
      const result = await completeProfile({
        ...form,
        role,
        accept_policies: true,
      })

      if (result?.verification_warning) {
        toast(result.verification_warning, {
          icon: '⚠️',
          duration: 7000,
        })
      }

      toast.success(
        'Cadastro completo! Bem-vindo(a) ao QUÉX.'
      )

      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err.message ||
          'Não foi possível salvar.'
      )
    } finally {
      setLoading(false)
    }
  }

  const roleBtn = active =>
    `rounded-xl py-3 text-sm font-medium border transition-colors duration-200 ${
      active
        ? 'bg-[#0D1273] text-white border-[#0D1273]'
        : 'bg-white text-gray-600 border-gray-200'
    }`

  return (
    <AuthLayout
      icon={UserCheck}
      title="Quase lá!"
      subtitle="Faltam alguns dados pra concluir seu cadastro"
      footer={
        <button
          type="button"
          onClick={logout}
          className="font-medium text-[#0D1273] hover:underline"
        >
          Cancelar e sair
        </button>
      }
    >
      <div className="mb-6 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => handleRole('buyer')}
          className={roleBtn(!isSeller)}
        >
          <User className="mr-2 inline h-4 w-4" />
          Comprador
        </button>

        <button
          type="button"
          onClick={() => handleRole('seller')}
          className={roleBtn(isSeller)}
        >
          <Store className="mr-2 inline h-4 w-4" />
          Vendedor
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        {isSeller ? (
          <VerifiedDocumentField
            kind="doc"
            value={form.cpf_cnpj}
            onChange={value => set('cpf_cnpj', value)}
            onVerificationChange={handleDocumentState}
            disabled={loading}
          />
        ) : (
          <VerifiedDocumentField
            kind="cpf"
            value={form.cpf}
            onChange={value => set('cpf', value)}
            onVerificationChange={handleDocumentState}
            disabled={loading}
          />
        )}

        {isSeller &&
          documentState?.kind === 'cnpj' && (
            <div className="space-y-2">
              <Label>Nome Fantasia</Label>

              <div className="relative">
                <Store className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <Input
                  className="pl-10"
                  required
                  value={form.business_name}
                  onChange={event =>
                    set('business_name', event.target.value)
                  }
                  placeholder="Nome usado no QUÉX"
                />
              </div>

              <p className="text-xs text-gray-400">
                A razão social vem da Receita Federal; somente o nome fantasia pode ser editado.
              </p>
            </div>
          )}

        {requiresPersonalName && (
          <div className="space-y-2">
            <Label>Nome completo</Label>
            <Input
              required
              autoComplete="name"
              maxLength={100}
              value={form.name}
              onChange={event => set('name', event.target.value)}
              placeholder="Nome e sobrenome"
            />
            <p className="text-xs text-gray-400">
              Informe pelo menos duas palavras, usando somente letras e espaços.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <Label>Data de Nascimento</Label>
          <Input
            type="date"
            required
            autoComplete="bday"
            value={form.birth_date}
            onChange={event => set('birth_date', event.target.value)}
          />
        </div>

        {isSeller && (
          <DeliverySetupFields
            enabled={form.entrega_disponivel}
            rate={form.valor_por_km}
            onEnabledChange={value =>
              set('entrega_disponivel', value)
            }
            onRateChange={value =>
              set('valor_por_km', value)
            }
            disabled={loading}
          />
        )}

        <div className="space-y-2">
          <Label>Número de telefone</Label>

          <div className="relative">
            <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <Input
              className="pl-10"
              required
              inputMode="tel"
              value={form.phone}
              onChange={event =>
                set('phone', event.target.value)
              }
              placeholder="(48) 99999-9999"
            />
          </div>
        </div>

        <AddressFields
          value={{
            cep: form.cep,
            numero: form.numero,
            complemento: form.complemento,
            rua: form.rua,
            bairro: form.bairro,
            cidade: form.cidade,
            uf: form.uf,
          }}
          onChange={setAddress}
          onValidityChange={setCepValid}
          disabled={loading}
        />

        <PolicyConsent
          checked={acceptPolicies}
          onChange={setAcceptPolicies}
          disabled={loading}
        />

        <Button
          className="h-12 w-full"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : (
            'Concluir cadastro'
          )}
        </Button>
      </form>
    </AuthLayout>
  )
}

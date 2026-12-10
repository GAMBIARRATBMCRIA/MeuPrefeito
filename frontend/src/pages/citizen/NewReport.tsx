import { useEffect, useRef, useState } from 'preact/hooks'
import { ApiError } from '../../api/client'
import { confirm, createOccurrence, listOccurrences, uploadImage } from '../../api/endpoints'
import type { Occurrence } from '../../api/types'
import { BackButton } from '../../components/BackButton'
import { MapPicker } from '../../components/MapPicker'
import { getCurrentPosition } from '../../lib/geo'
import type { LatLng } from '../../lib/format'
import { resizeImage } from '../../lib/image'
import { go } from '../../lib/nav'
import { toast } from '../../lib/toast'
import { categories } from '../../store/categories'
import { session } from '../../store/session'

const inputCls =
  'w-full px-3.5 py-2.5 bg-resolve-bg/50 border border-resolve-border rounded-xl text-base sm:text-sm text-resolve-text focus:outline-none focus:border-resolve-action'

const cameraIcon = (
  <>
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="12" cy="13" r="4" />
  </>
)

function errMsg(e: unknown) {
  return e instanceof ApiError ? e.message : 'Erro inesperado. Tente novamente.'
}

export function NewReport() {
  const me = session.value?.user
  const [step, setStep] = useState(1)
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [address, setAddress] = useState('')
  const [coords, setCoords] = useState<LatLng | null>(null)
  const [similar, setSimilar] = useState<Occurrence[]>([])
  const [ignoredFor, setIgnoredFor] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const cameraInput = useRef<HTMLInputElement>(null)
  const deviceInput = useRef<HTMLInputElement>(null)

  const cats = categories.value
  const category = cats.find((c) => c.id === categoryId)

  useEffect(() => {
    if (!categoryId && cats.length) setCategoryId(cats[0].id)
  }, [cats.length])

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  function onFile(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast('Selecione um arquivo de imagem.', 'warning')
      return
    }
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
    toast('Fotografia anexada com sucesso.')
  }

  function toStep2() {
    const t = title.trim()
    if (t.length < 3 || t.length > 200) {
      toast('Informe um título curto (3 a 200 caracteres) para identificar o problema.', 'warning')
      return
    }
    if (!categoryId) {
      toast('Selecione uma categoria.', 'warning')
      return
    }
    setStep(2)
  }

  function toStep3() {
    if (description.trim().length < 10) {
      toast('Descreva o problema com pelo menos 10 caracteres.', 'warning')
      return
    }
    if (!neighborhood.trim()) {
      toast('Digite o nome do bairro onde o problema está.', 'warning')
      return
    }
    setStep(3)
  }

  async function checkSimilar() {
    const nb = neighborhood.trim()
    if (!nb || !category) {
      setSimilar([])
      return
    }
    try {
      const res = await listOccurrences({ category: category.slug, neighborhood: nb, limit: 5 })
      setSimilar(res.data.filter((o) => o.status !== 'VALIDADA').slice(0, 2))
    } catch {
      setSimilar([])
    }
  }

  async function confirmExisting(id: string) {
    try {
      await confirm(id)
      toast('Sua confirmação foi adicionada. Obrigado por participar!')
    } catch (e) {
      if (!(e instanceof ApiError && e.code === 'ALREADY_CONFIRMED')) {
        toast(errMsg(e), 'danger')
        return
      }
      toast('Sua confirmação já está registrada nesta ocorrência.', 'warning')
    }
    go(`/ocorrencia/${id}`)
  }

  async function useGps() {
    try {
      const pos = await getCurrentPosition()
      setCoords(pos)
      toast('Localização obtida via GPS. Você pode ajustar o pino no mapa.')
    } catch {
      toast('Não foi possível obter sua localização. Marque o ponto no mapa ou continue sem coordenadas.', 'warning')
    }
  }

  async function submit() {
    setSending(true)
    try {
      let imageUrl: string | undefined
      if (photo) {
        const resized = await resizeImage(photo).catch(() => photo)
        imageUrl = (await uploadImage(resized, resized.name)).url
      }
      const created = await createOccurrence({
        title: title.trim(),
        description: description.trim(),
        categoryId,
        neighborhood: neighborhood.trim(),
        address: address.trim() || undefined,
        imageUrl,
        latitude: coords?.lat,
        longitude: coords?.lng,
      })
      toast('Ocorrência registrada com sucesso!')
      go(`/ocorrencia/${created.id}`)
    } catch (e) {
      toast(errMsg(e), 'danger')
      setSending(false)
    }
  }

  const nbKey = neighborhood.trim().toLowerCase()
  const showSimilar = step === 2 && similar.length > 0 && ignoredFor !== nbKey

  return (
    <div class="px-4 pt-4 pb-6 space-y-4 fade-in">
      <div class="flex items-center justify-between">
        <BackButton label={step > 1 ? 'Etapa anterior' : 'Cancelar'} onClick={() => (step > 1 ? setStep(step - 1) : go('/'))} />
        <span class="text-xs font-bold text-resolve-action">Etapa {step} de 3</span>
      </div>
      <div class="w-full h-2 bg-white rounded-full overflow-hidden border border-resolve-border">
        <div class="h-full bg-resolve-action transition-all duration-300" style={{ width: `${(step / 3) * 100}%` }} />
      </div>

      <input ref={cameraInput} type="file" accept="image/*" capture="environment" class="hidden" onChange={(e) => onFile(e.currentTarget)} />
      <input ref={deviceInput} data-testid="device-input" type="file" accept="image/*" class="hidden" onChange={(e) => onFile(e.currentTarget)} />

      {step === 1 && (
        <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-4">
          <div>
            <h1 class="font-display font-bold text-base text-resolve-text">1. Fotografia e identificação</h1>
            <p class="text-xs text-resolve-muted mt-0.5">Uma foto ajuda a comunidade e os responsáveis a localizarem o problema.</p>
          </div>

          <div class="space-y-2">
            <div
              onClick={() => cameraInput.current?.click()}
              role="button"
              tabIndex={0}
              aria-label="Toque para abrir a câmera e fotografar o problema"
              class="relative w-full h-48 rounded-2xl border-2 border-dashed border-resolve-mint bg-resolve-bg/70 hover:bg-resolve-bg overflow-hidden cursor-pointer flex flex-col items-center justify-center transition group"
            >
              {preview ? (
                <>
                  <img src={preview} alt="Pré-visualização do problema" class="w-full h-full object-cover" />
                  <div class="absolute inset-0 bg-black/30 flex flex-col items-center justify-center text-white opacity-95 group-hover:bg-black/45 transition">
                    <span class="w-12 h-12 rounded-full bg-resolve-primary/90 border border-resolve-mint flex items-center justify-center shadow-md">
                      <svg class="w-6 h-6 text-resolve-mint" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        {cameraIcon}
                      </svg>
                    </span>
                    <span class="text-xs font-semibold mt-2 px-3 py-1 rounded-full bg-black/60">Toque na imagem para abrir a câmera</span>
                  </div>
                </>
              ) : (
                <>
                  <span class="w-14 h-14 rounded-2xl bg-resolve-primary text-resolve-mint flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                    <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                      {cameraIcon}
                    </svg>
                  </span>
                  <span class="font-display font-bold text-sm text-resolve-primary mt-2.5">Toque aqui para abrir a câmera</span>
                  <span class="text-[11px] text-resolve-muted mt-0.5">Fotografe o problema diretamente no local (opcional)</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => deviceInput.current?.click()}
              class="w-full py-2.5 px-3.5 rounded-xl bg-white hover:bg-resolve-bg text-resolve-primary border border-resolve-border text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              <svg class="w-4 h-4 text-resolve-action" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span>Enviar foto do dispositivo</span>
            </button>
          </div>

          <div>
            <label for="wizardTitleInput" class="block text-xs font-semibold text-resolve-text mb-1">Título curto do problema *</label>
            <input
              id="wizardTitleInput"
              type="text"
              maxLength={200}
              value={title}
              onInput={(e) => setTitle(e.currentTarget.value)}
              placeholder="Ex.: Buraco próximo ao cruzamento da escola"
              class={inputCls}
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-resolve-text mb-1.5">Categoria *</label>
            <div class="grid grid-cols-2 gap-2">
              {cats.map((c) => (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryId(c.id)
                    setIgnoredFor(null)
                  }}
                  class={`p-2.5 rounded-xl border text-left text-xs font-semibold transition ${
                    categoryId === c.id ? 'bg-resolve-primary text-white border-resolve-primary' : 'bg-white text-resolve-text border-resolve-border hover:bg-resolve-bg'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={toStep2}
            class="w-full py-3 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-sm shadow-sm transition"
          >
            Continuar para localização
          </button>
        </div>
      )}

      {step === 2 && (
        <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-4">
          <div>
            <h1 class="font-display font-bold text-base text-resolve-text">2. Descrição e localização geográfica</h1>
            <p class="text-xs text-resolve-muted mt-0.5">Informe os detalhes e confira o ponto exato no mapa.</p>
          </div>

          <div>
            <label for="wizardDescInput" class="block text-xs font-semibold text-resolve-text mb-1">O que está acontecendo? *</label>
            <textarea
              id="wizardDescInput"
              rows={3}
              maxLength={2000}
              value={description}
              onInput={(e) => setDescription(e.currentTarget.value)}
              placeholder="Descreva brevemente o problema e pontos de referência..."
              class={inputCls}
            />
            <p class="text-[11px] text-resolve-muted mt-1">Mínimo de 10 caracteres ({description.trim().length}/10).</p>
          </div>

          <div class="grid grid-cols-1 gap-3">
            <div>
              <label for="wizardNeighborhoodInput" class="block text-xs font-semibold text-resolve-text mb-1">Bairro *</label>
              <input
                id="wizardNeighborhoodInput"
                type="text"
                value={neighborhood}
                onInput={(e) => setNeighborhood(e.currentTarget.value)}
                onBlur={checkSimilar}
                placeholder="Digite o nome do bairro (ex.: Centro, São José)"
                class={inputCls}
              />
            </div>
            <div>
              <label for="wizardAddressInput" class="block text-xs font-semibold text-resolve-text mb-1">Rua ou ponto de referência</label>
              <input
                id="wizardAddressInput"
                type="text"
                value={address}
                onInput={(e) => setAddress(e.currentTarget.value)}
                placeholder="Ex.: Em frente ao nº 250 ou próximo à praça"
                class={inputCls}
              />
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-resolve-text">Localização no mapa</span>
              <button type="button" onClick={useGps} class="text-xs font-semibold text-resolve-action hover:underline inline-flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
                </svg>
                <span>Usar GPS atual</span>
              </button>
            </div>
            <MapPicker value={coords} label={neighborhood.trim()} onChange={setCoords} />
          </div>

          {showSimilar && (
            <div data-testid="similar-warning" class="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 space-y-2.5">
              <div class="flex items-start gap-2">
                <svg class="w-4 h-4 text-amber-800 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <div>
                  <p class="font-display font-bold text-xs text-amber-950">Já existe ocorrência parecida nessa região</p>
                  <p class="text-[11px] text-amber-900 mt-0.5">Você pode confirmar o registro abaixo em vez de criar um duplicado:</p>
                </div>
              </div>
              {similar.map((sim) => (
                <div class="p-2.5 rounded-xl bg-white border border-amber-200 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-xs font-bold text-resolve-text truncate">{sim.title}</p>
                    <p class="text-[11px] text-resolve-muted">
                      {sim.neighborhood} • {sim.confirmationCount} confirmações
                    </p>
                  </div>
                  {sim.reporterId !== me?.id ? (
                    <button
                      type="button"
                      onClick={() => confirmExisting(sim.id)}
                      class="px-2.5 py-1.5 rounded-lg bg-resolve-action text-white text-[11px] font-semibold shrink-0"
                    >
                      Confirmar este
                    </button>
                  ) : (
                    <span class="text-[11px] font-semibold text-resolve-muted shrink-0">Registrada por você</span>
                  )}
                </div>
              ))}
              <button type="button" onClick={() => setIgnoredFor(nbKey)} class="text-[11px] font-semibold text-amber-900 underline">
                Não é o mesmo problema, continuar meu registro
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={toStep3}
            class="w-full py-3 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-sm shadow-sm transition"
          >
            Revisar ocorrência
          </button>
        </div>
      )}

      {step === 3 && (
        <div class="bg-white rounded-2xl p-4 border border-resolve-border shadow-card space-y-4">
          <div>
            <h1 class="font-display font-bold text-base text-resolve-text">3. Revise antes de enviar</h1>
            <p class="text-xs text-resolve-muted mt-0.5">Confira se a foto, o bairro e a descrição estão claros.</p>
          </div>
          <div class="rounded-2xl border border-resolve-border overflow-hidden bg-resolve-bg/40">
            <img src={preview ?? '/placeholder.svg'} alt="Foto da ocorrência" class="w-full h-44 object-cover bg-resolve-bg" />
            <div class="p-3.5 space-y-2">
              <span class="inline-block px-2.5 py-0.5 rounded-full bg-resolve-bg text-resolve-action text-[11px] font-semibold border border-resolve-border">
                {category?.name}
              </span>
              <h2 class="font-display font-bold text-base text-resolve-text">{title.trim()}</h2>
              <p class="text-xs text-resolve-text/90 leading-relaxed whitespace-pre-line">{description.trim()}</p>
              <div class="pt-2 border-t border-resolve-border text-xs text-resolve-muted space-y-1">
                <p>
                  <strong class="text-resolve-text">Bairro:</strong> {neighborhood.trim()}
                </p>
                {address.trim() && (
                  <p>
                    <strong class="text-resolve-text">Referência:</strong> {address.trim()}
                  </p>
                )}
                <p>
                  <strong class="text-resolve-text">Coordenadas marcadas:</strong>{' '}
                  {coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : 'Não informadas'}
                </p>
                {!photo && <p>Sem fotografia anexada.</p>}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={sending}
            class="w-full py-3.5 px-4 rounded-xl bg-resolve-action hover:bg-resolve-actionHover text-white font-semibold text-sm shadow-sm transition disabled:opacity-70"
          >
            {sending ? 'Enviando...' : 'Enviar ocorrência agora'}
          </button>
        </div>
      )}
    </div>
  )
}

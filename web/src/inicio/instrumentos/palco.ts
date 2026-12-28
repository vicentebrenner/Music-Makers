import * as THREE from 'three'
import type { Tema } from '../../preferencias/contexto'
import { criaBateria } from './bateria'
import { criaGaita } from './gaita'
import { criaGuitarra } from './guitarra'
import { estudio, sombraDoChao } from './texturas'
import { criaViolao } from './violao'

export type Instrumento = {
  objeto: THREE.Group
  // O que dá para tocar
  alvos: THREE.Object3D[]
  toca: (alvo: THREE.Object3D, ponto: THREE.Vector3) => void
  // O mouse passando por cima, para dedilhar
  passa?: (alvo: THREE.Object3D, ponto: THREE.Vector3) => void
  pinta: (tema: Tema) => void
  // Movimento próprio, que não roda para quem pediu menos animação
  move: (tempo: number) => void
  ajusta?: (semMovimento: boolean) => void
}

const CRIA = { gaita: criaGaita, bateria: criaBateria, violao: criaViolao, guitarra: criaGuitarra }
export type NomeInstrumento = keyof typeof CRIA
export type Palco = ReturnType<typeof montaPalco>

// Divide a montagem em partes, para o celular lento responder ao dedo entre uma e outra
const folga = () => new Promise((segue) => setTimeout(segue, 30))

export function montaPalco(canvas: HTMLCanvasElement) {
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches
  const celular = innerWidth < 800
  const fim = new AbortController()

  const renderizador = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderizador.toneMapping = THREE.NeutralToneMapping
  renderizador.shadowMap.enabled = true
  // Essa conferência trava a página por meio segundo e só serve para desenvolver
  renderizador.debug.checkShaderErrors = import.meta.env.DEV
  renderizador.shadowMap.type = THREE.PCFShadowMap
  let nitidez = Math.min(devicePixelRatio, celular ? 2 : 1.75)
  renderizador.setPixelRatio(nitidez)

  const cena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 60)
  const ambiente = new THREE.PMREMGenerator(renderizador).fromScene(estudio(), 0.02)
  cena.environment = ambiente.texture
  cena.environmentIntensity = 0.8

  const luz = new THREE.DirectionalLight('#fff', 2.3)
  luz.position.set(-4, 6, 8)
  luz.castShadow = true
  luz.shadow.mapSize.setScalar(celular ? 1024 : 2048)
  luz.shadow.radius = 5
  luz.shadow.bias = -0.0006
  luz.shadow.normalBias = 0.02
  Object.assign(luz.shadow.camera, { left: -4.5, right: 4.5, top: 4, bottom: -4, near: 2, far: 20 })
  const contraluz = new THREE.DirectionalLight('#fff', 1.4)
  contraluz.position.set(6, 3, -3)
  const giro = new THREE.Group()
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshBasicMaterial({ map: sombraDoChao(), transparent: true, depthWrite: false }))
  chao.rotation.x = -Math.PI / 2
  chao.position.y = -2.62
  cena.add(luz, contraluz, giro, chao)

  let mudou = true
  const redesenha = () => (mudou = true)
  const prontos: Partial<Record<NomeInstrumento, Instrumento>> = {}
  const preparos: Partial<Record<NomeInstrumento, Promise<Instrumento>>> = {}
  let atual: Instrumento | undefined
  let pedido: NomeInstrumento | undefined
  let tema: Tema = 'claro'
  let entrada = 1

  const prepara = (nome: NomeInstrumento) =>
    (preparos[nome] ??= (async () => {
      await folga()
      const novo = (prontos[nome] = CRIA[nome](redesenha))
      novo.pinta(tema)
      await folga()
      await renderizador.compileAsync(novo.objeto, camera, cena)
      await folga()
      return novo
    })())

  // Deixa os outros prontos em segundo plano, um por vez. O desenho escondido manda tudo para a placa de vídeo,
  // e o atual volta por cima antes de a tela atualizar
  const adianta = async () => {
    for (const nome of Object.keys(CRIA) as NomeInstrumento[]) {
      if (preparos[nome]) continue
      await new Promise((segue) => setTimeout(segue, 400))
      if (fim.signal.aborted) return
      const novo = await prepara(nome)
      if (fim.signal.aborted) return
      if (!atual || novo === atual) continue
      giro.remove(atual.objeto)
      giro.add(novo.objeto)
      renderizador.render(cena, camera)
      giro.remove(novo.objeto)
      giro.add(atual.objeto)
      renderizador.render(cena, camera)
    }
  }

  // Só troca o que está no palco quando o novo já está preparado
  const troca = async (nome: NomeInstrumento) => {
    pedido = nome
    const novo = await prepara(nome)
    novo.pinta(tema)
    if (pedido !== nome || fim.signal.aborted) return
    if (atual) {
      giro.remove(atual.objeto)
      entrada = semMovimento ? 1 : 0
    }
    atual = novo
    giro.add(novo.objeto)
    mudou = true
    quadro(anterior)
  }

  const mouse = { x: 0, y: 0 }
  const olhar = { x: 0, y: 0 }

  // Aparelho lento: baixa a nitidez aos poucos até a animação ficar lisa
  let anterior = 0
  let quadros = 0
  let soma = 0
  const poupa = (tempo: number) => {
    const duracao = tempo - anterior
    anterior = tempo
    if (duracao > 200) return
    soma += duracao
    if (++quadros < 45) return
    if (soma / quadros > 22 && nitidez > 1) {
      nitidez = Math.max(1, nitidez * 0.8)
      renderizador.setPixelRatio(nitidez)
    }
    quadros = soma = 0
  }

  const quadro = (tempo: number) => {
    if (!atual || (semMovimento && !mudou)) return
    mudou = false
    if (!semMovimento) {
      atual.move(tempo)
      olhar.x += (mouse.x - olhar.x) * 0.06
      olhar.y += (mouse.y - olhar.y) * 0.06
      entrada += (1 - entrada) * 0.12
      poupa(tempo)
    }
    atual.ajusta?.(semMovimento)
    giro.scale.setScalar(0.85 + entrada * 0.15)
    giro.rotation.set(0.1 + olhar.y * 0.14, -0.2 + olhar.x * 0.42 - (1 - entrada) * 0.9 + (semMovimento ? 0 : Math.min(0.5, scrollY / 1600)), 0)
    renderizador.render(cena, camera)
  }

  const tamanho = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth) return
    renderizador.setSize(clientWidth, clientHeight, false)
    const meiaAltura = Math.tan(THREE.MathUtils.degToRad(12))
    camera.aspect = clientWidth / clientHeight
    camera.position.set(0, 0.35, Math.max(2.75, 3.25 / camera.aspect) / meiaAltura + 1)
    camera.lookAt(0, -0.12, 0)
    camera.updateProjectionMatrix()
    mudou = true
    quadro(anterior)
  })
  tamanho.observe(canvas)

  // Fora da tela, para de desenhar
  const visivel = new IntersectionObserver(([{ isIntersecting }]) => renderizador.setAnimationLoop(isIntersecting ? quadro : null))
  visivel.observe(canvas)

  const mira = new THREE.Raycaster()
  const acerta = (e: MouseEvent) => {
    if (!atual) return
    const area = canvas.getBoundingClientRect()
    mira.setFromCamera(new THREE.Vector2(((e.clientX - area.left) / area.width) * 2 - 1, 1 - ((e.clientY - area.top) / area.height) * 2), camera)
    const acerto = mira.intersectObjects(atual.alvos)[0]
    return acerto && ([acerto.object, atual.objeto.worldToLocal(acerto.point)] as const)
  }

  addEventListener(
    'pointermove',
    (e) => {
      mouse.x = e.clientX / innerWidth - 0.5
      mouse.y = e.clientY / innerHeight - 0.5
      if (e.target !== canvas || !atual?.passa || e.pointerType === 'touch') return
      const acerto = acerta(e)
      if (acerto) atual.passa(...acerto)
    },
    { passive: true, signal: fim.signal },
  )
  canvas.addEventListener(
    'click',
    (e) => {
      const acerto = acerta(e)
      if (acerto) atual!.toca(...acerto)
      mudou = true
    },
    { signal: fim.signal },
  )

  return {
    troca,
    adianta,
    pinta(novo: Tema) {
      tema = novo
      atual?.pinta(tema)
      mudou = true
    },
    desmonta() {
      fim.abort()
      tamanho.disconnect()
      visivel.disconnect()
      renderizador.setAnimationLoop(null)
      for (const objeto of [chao, ...Object.values(prontos).map((i) => i.objeto)]) {
        objeto.traverse((peca) => {
          if (!(peca instanceof THREE.Mesh)) return
          peca.geometry.dispose()
          for (const material of [peca.material].flat()) {
            material.map?.dispose()
            material.dispose()
          }
        })
      }
      ambiente.dispose()
      renderizador.dispose()
    },
  }
}

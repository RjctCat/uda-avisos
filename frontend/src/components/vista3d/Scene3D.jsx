import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const COLORES = {
  fondo: "#0c1a13",
  suelo: "#10271a",
  superficie: "#064227",
  verde: "#0e633d",
  oro: "#df9e18",
  tinta: "#14281d",
  papel: "#f6f4ee",
  linea: "#d8d1bd",
  mute: "#5d6b62",
  urgente: "#b3392b",
};

const FUENTE_TEXTO = '"Public Sans", system-ui, sans-serif';
const FUENTE_TITULO = 'Newsreader, Georgia, serif';

const COLORES_CATEGORIA = {
  urgente: COLORES.urgente,
  importante: COLORES.oro,
  becas: COLORES.oro,
  "becas y convocatorias": COLORES.oro,
  eventos: "#80622b",
  bienestar: "#557345",
  académico: COLORES.verde,
  administrativo: "#426c54",
};

const ANCHO_TABLERO_RESUMEN = 3.1;
const SEPARACION_MINIMA_TABLEROS = 0.5;
const MAX_AVISOS_TABLERO = 12;

function distribucionTableros(cantidad) {
  const spread = cantidad <= 1 ? 0 : Math.min(Math.PI * 0.68, cantidad * 0.42);
  return { spread };
}

function colorCategoria(aviso) {
  const clave = aviso.categoria?.nombre?.toLocaleLowerCase("es") || "";
  return COLORES_CATEGORIA[clave] || (aviso.importancia === "urgente" ? COLORES.urgente : COLORES.verde);
}

function fechaCorta(aviso) {
  const fecha = new Date(aviso.fecha_publicacion || aviso.creado_en);
  return Number.isNaN(fecha.getTime())
    ? "Aviso vigente"
    : fecha.toLocaleDateString("es-BO", { day: "2-digit", month: "short" });
}

function envolverTexto(ctx, texto, x, y, ancho, altoLinea, maxLineas = 4) {
  const palabras = String(texto || "").trim().split(/\s+/);
  let linea = "";
  let lineas = 0;

  for (const palabra of palabras) {
    const prueba = `${linea}${palabra} `;
    if (ctx.measureText(prueba).width > ancho && linea) {
      ctx.fillText(linea.trim(), x, y);
      linea = `${palabra} `;
      y += altoLinea;
      lineas += 1;
      if (lineas >= maxLineas - 1) {
        ctx.fillText(`${linea.trim()}…`, x, y);
        return;
      }
    } else {
      linea = prueba;
    }
  }
  if (linea.trim()) ctx.fillText(linea.trim(), x, y);
}

function texturaResumen(datos) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 960;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el contexto de dibujo para un tablero 3D.");

  const gradiente = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradiente.addColorStop(0, "#fffdf7");
  gradiente.addColorStop(1, COLORES.papel);
  ctx.fillStyle = gradiente;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(6, 66, 39, 0.08)";
  for (let x = 32; x < canvas.width; x += 32) {
    for (let y = 180; y < canvas.height - 80; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = datos.accentColor;
  ctx.fillRect(0, 0, canvas.width, 24);
  ctx.font = `700 26px ${FUENTE_TEXTO}`;
  ctx.fillText(String(datos.kicker || "").toLocaleUpperCase("es"), 48, 86);
  ctx.fillStyle = COLORES.tinta;
  ctx.font = `600 48px ${FUENTE_TITULO}`;
  envolverTexto(ctx, datos.title, 48, 152, canvas.width - 96, 58, 3);
  ctx.fillStyle = COLORES.mute;
  ctx.font = `400 26px ${FUENTE_TEXTO}`;
  envolverTexto(ctx, datos.subtitle, 48, 345, canvas.width - 96, 36, 3);

  ctx.strokeStyle = "rgba(20, 40, 29, 0.2)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 475);
  ctx.lineTo(canvas.width - 48, 475);
  ctx.stroke();

  datos.previewItems.slice(0, 3).forEach((item, index) => {
    const y = 510 + index * 112;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.roundRect(48, y, canvas.width - 96, 92, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(20, 40, 29, 0.14)";
    ctx.stroke();
    ctx.fillStyle = index === 1 ? COLORES.oro : COLORES.verde;
    ctx.beginPath();
    ctx.roundRect(48, y, 12, 92, [16, 0, 0, 16]);
    ctx.fill();
    ctx.fillStyle = COLORES.tinta;
    ctx.font = `600 25px ${FUENTE_TEXTO}`;
    envolverTexto(ctx, item, 80, y + 54, canvas.width - 160, 30, 1);
  });

  ctx.fillStyle = "#e9e4d7";
  ctx.fillRect(0, canvas.height - 96, canvas.width, 96);
  ctx.fillStyle = COLORES.verde;
  ctx.font = `700 26px ${FUENTE_TEXTO}`;
  ctx.fillText(datos.countText, 48, canvas.height - 38);
  ctx.fillStyle = COLORES.tinta;
  ctx.font = `600 24px ${FUENTE_TEXTO}`;
  ctx.textAlign = "right";
  ctx.fillText("ABRIR TABLERO →", canvas.width - 48, canvas.height - 38);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function texturaCabecera(carrera) {
  const canvas = document.createElement("canvas");
  canvas.width = 1400;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el contexto de dibujo para el tablero de carrera.");

  ctx.fillStyle = COLORES.superficie;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = COLORES.oro;
  ctx.fillRect(0, 0, canvas.width, 14);
  ctx.fillStyle = "#f4e3b2";
  ctx.font = `700 26px ${FUENTE_TEXTO}`;
  ctx.fillText(String(carrera.facultadNombre || "TABLERO UNIVERSITARIO").toLocaleUpperCase("es"), 44, 68);
  ctx.fillStyle = "#fffdf7";
  ctx.font = `600 54px ${FUENTE_TITULO}`;
  ctx.fillText(`Tablero Oficial: ${carrera.nombre}`, 44, 142);
  ctx.fillStyle = "#d5dfd3";
  ctx.font = `500 26px ${FUENTE_TEXTO}`;
  ctx.fillText("Haz clic en cualquier aviso para leer el comunicado completo", 44, 198);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function texturaAviso(aviso) {
  const canvas = document.createElement("canvas");
  canvas.width = 760;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el contexto de dibujo para un aviso 3D.");
  const accent = colorCategoria(aviso);

  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, canvas.width, 16);
  ctx.fillStyle = COLORES.tinta;
  ctx.font = `700 19px ${FUENTE_TEXTO}`;
  ctx.fillText(String(aviso.categoria?.nombre || "Aviso").toLocaleUpperCase("es"), 28, 52);
  ctx.fillStyle = COLORES.mute;
  ctx.font = `600 18px ${FUENTE_TEXTO}`;
  ctx.textAlign = "right";
  ctx.fillText(fechaCorta(aviso), canvas.width - 28, 52);
  ctx.textAlign = "left";
  ctx.fillStyle = COLORES.tinta;
  ctx.font = `600 31px ${FUENTE_TITULO}`;
  envolverTexto(ctx, aviso.titulo, 28, 105, canvas.width - 56, 37, 2);

  ctx.strokeStyle = COLORES.linea;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 174);
  ctx.lineTo(canvas.width - 28, 174);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const resumenX = aviso.imagen_url ? 260 : 28;
  if (aviso.imagen_url) {
    const area = { x: 28, y: 194, width: 208, height: 160 };
    ctx.fillStyle = "#e9e4d7";
    ctx.fillRect(area.x, area.y, area.width, area.height);
    const imagen = new Image();
    imagen.crossOrigin = "anonymous";
    imagen.onload = () => {
      const escala = Math.max(area.width / imagen.naturalWidth, area.height / imagen.naturalHeight);
      const ancho = imagen.naturalWidth * escala;
      const alto = imagen.naturalHeight * escala;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(area.x, area.y, area.width, area.height, 8);
      ctx.clip();
      ctx.drawImage(imagen, area.x + (area.width - ancho) / 2, area.y + (area.height - alto) / 2, ancho, alto);
      ctx.restore();
      texture.needsUpdate = true;
    };
    imagen.src = aviso.imagen_url;
  }

  ctx.fillStyle = "#405347";
  ctx.font = `400 20px ${FUENTE_TEXTO}`;
  envolverTexto(ctx, aviso.resumen || aviso.contenido, resumenX, 211, canvas.width - resumenX - 28, 27, 4);
  ctx.fillStyle = "#e9e4d7";
  ctx.fillRect(0, canvas.height - 48, canvas.width, 48);
  ctx.fillStyle = COLORES.verde;
  ctx.font = `700 18px ${FUENTE_TEXTO}`;
  ctx.fillText("VER COMUNICADO COMPLETO →", 28, canvas.height - 18);

  return texture;
}

function liberarObjeto(objeto) {
  objeto.traverse((hijo) => {
    hijo.geometry?.dispose();
    const materiales = Array.isArray(hijo.material) ? hijo.material : [hijo.material];
    materiales.filter(Boolean).forEach((material) => {
      material.map?.dispose();
      material.dispose();
    });
  });
}

export default function Scene3D({
  lightMode,
  level,
  boards,
  notices,
  career,
  onSelect,
  onOpenNotice,
  onHover,
  onError,
}) {
  const containerRef = useRef(null);
  const controllerRef = useRef(null);
  const callbacksRef = useRef({});
  callbacksRef.current = { onSelect, onOpenNotice, onHover, onError };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch (error) {
      callbacksRef.current.onError?.(error);
      return undefined;
    }

    const scene = new THREE.Scene();
    let groundMaterial;
    let gridMaterials = [];
    function setSceneTheme(isLight) {
      const background = isLight ? "#e9eee6" : COLORES.fondo;
      scene.background = new THREE.Color(background);
      scene.fog = new THREE.FogExp2(background, isLight ? 0.009 : 0.022);
      groundMaterial?.color.set(isLight ? "#dce6d8" : COLORES.suelo);
      const gridColors = isLight ? ["#849a83", "#b8c6b5"] : ["#35543a", "#1a3323"];
      gridMaterials.forEach((material, index) => material.color.set(gridColors[index]));
    }
    setSceneTheme(lightMode);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 150);
    camera.position.set(0, 7.5, 16);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 4.2;
    controls.maxDistance = 30;
    controls.target.set(0, 2.2, 0);

    const cameraGoal = {
      pos: new THREE.Vector3(0, 6.2, 13.5),
      target: new THREE.Vector3(0, 2.3, -2.5),
      animating: false,
    };
    controls.addEventListener("start", () => { cameraGoal.animating = false; });

    const ambientLight = new THREE.HemisphereLight("#f4e3b2", "#14281d", 0.95);
    ambientLight.position.set(0, 25, 0);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight("#fff8e8", 1.65);
    keyLight.position.set(12, 22, 14);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 55;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(COLORES.oro, 18, 35);
    rimLight.position.set(0, 8, -12);
    scene.add(rimLight);

    groundMaterial = new THREE.MeshStandardMaterial({
      color: lightMode ? "#dce6d8" : COLORES.suelo,
      roughness: 0.72,
      metalness: 0.2,
    });
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(42, 64),
      groundMaterial,
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(
      64,
      64,
      lightMode ? "#849a83" : "#35543a",
      lightMode ? "#b8c6b5" : "#1a3323",
    );
    gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
    grid.position.y = 0.01;
    scene.add(grid);

    const plazaRing = new THREE.Mesh(
      new THREE.RingGeometry(8.8, 9.05, 64),
      new THREE.MeshBasicMaterial({ color: COLORES.oro, side: THREE.DoubleSide, transparent: true, opacity: 0.42 }),
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.02;
    scene.add(plazaRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.3, 64),
      new THREE.MeshBasicMaterial({ color: "#b8c2ae", side: THREE.DoubleSide, transparent: true, opacity: 0.27 }),
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.02;
    scene.add(innerRing);

    const pillarMaterial = new THREE.MeshStandardMaterial({ color: "#203f2b", roughness: 0.5, metalness: 0.35 });
    const stripMaterial = new THREE.MeshBasicMaterial({ color: COLORES.oro });
    const pillarCount = 9;
    const pillarRadius = 15.5;
    for (let index = 0; index < pillarCount; index += 1) {
      const angle = THREE.MathUtils.lerp(-Math.PI * 0.78, -Math.PI * 0.22, index / (pillarCount - 1));
      const pillar = new THREE.Group();
      pillar.position.set(Math.cos(angle) * pillarRadius, 0, Math.sin(angle) * pillarRadius);
      pillar.lookAt(0, 0, 0);

      const column = new THREE.Mesh(new THREE.BoxGeometry(0.65, 7.5, 0.65), pillarMaterial);
      column.position.y = 3.75;
      column.castShadow = true;
      column.receiveShadow = true;
      pillar.add(column);

      const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6.2, 0.08), stripMaterial);
      led.position.set(0, 3.75, 0.34);
      pillar.add(led);
      scene.add(pillar);
    }

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(pillarRadius, 0.28, 12, 64, Math.PI * 0.56),
      pillarMaterial,
    );
    arch.rotation.x = Math.PI / 2;
    arch.rotation.z = Math.PI * 0.22;
    arch.position.y = 7.6;
    scene.add(arch);

    const particlePositions = new Float32Array(140 * 3);
    for (let index = 0; index < 140; index += 1) {
      particlePositions[index * 3] = (Math.random() - 0.5) * 34;
      particlePositions[index * 3 + 1] = Math.random() * 11 + 0.5;
      particlePositions[index * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    scene.add(new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({ color: "#e5cb82", size: 0.09, transparent: true, opacity: 0.45 }),
    ));

    const boardsContainer = new THREE.Group();
    scene.add(boardsContainer);
    let interactiveMeshes = [];
    let animatedBoards = [];

    function clearBoards() {
      while (boardsContainer.children.length) {
        const objeto = boardsContainer.children[0];
        boardsContainer.remove(objeto);
        liberarObjeto(objeto);
      }
      interactiveMeshes = [];
      animatedBoards = [];
    }

    function addPhysicalBoard({ width, height, texture, accentColor, userData }) {
      const group = new THREE.Group();
      const frameMaterial = new THREE.MeshStandardMaterial({ color: "#354b35", roughness: 0.4, metalness: 0.65 });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, height + 0.28, 0.22), frameMaterial);
      frame.position.y = height / 2 + 0.85;
      frame.castShadow = true;
      frame.receiveShadow = true;
      group.add(frame);

      const glowMaterial = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      });
      const glow = new THREE.Mesh(new THREE.BoxGeometry(width + 0.34, height + 0.34, 0.14), glowMaterial);
      glow.position.y = height / 2 + 0.85;
      group.add(glow);

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({ map: texture, roughness: 0.3, metalness: 0.05 }),
      );
      screen.position.set(0, height / 2 + 0.85, 0.12);
      screen.userData = { ...userData, glowMat: glowMaterial, parentGroup: group };
      group.add(screen);
      interactiveMeshes.push(screen);

      const legGeometry = new THREE.CylinderGeometry(0.08, 0.11, 0.9, 16);
      [-width * 0.32, width * 0.32].forEach((x) => {
        const leg = new THREE.Mesh(legGeometry, frameMaterial);
        leg.position.set(x, 0.45, 0);
        leg.castShadow = true;
        group.add(leg);
      });
      const base = new THREE.Mesh(new THREE.BoxGeometry(width * 0.85, 0.12, 0.65), frameMaterial);
      base.position.y = 0.06;
      base.receiveShadow = true;
      group.add(base);
      return group;
    }

    function buildSummaryBoards(boardData) {
      const count = boardData.length;
      const { spread } = distribucionTableros(count);
      boardData.forEach((boardDataItem, index) => {
        const angle = count === 1 ? 0 : THREE.MathUtils.lerp(-spread / 2, spread / 2, index / (count - 1));
        const board = addPhysicalBoard({
          width: ANCHO_TABLERO_RESUMEN,
          height: 3.9,
          texture: texturaResumen(boardDataItem),
          accentColor: boardDataItem.accentColor || COLORES.verde,
          userData: {
            type: boardDataItem.type,
            id: boardDataItem.id,
            title: boardDataItem.title,
            kicker: boardDataItem.kicker,
            subtitle: boardDataItem.subtitle,
            color: boardDataItem.accentColor || COLORES.verde,
          },
        });
        const x = (index - (count - 1) / 2) * (ANCHO_TABLERO_RESUMEN + SEPARACION_MINIMA_TABLEROS);
        const z = -5.4 + (1 - Math.cos(angle)) * 9.5;
        board.position.set(x, 0, z);
        board.lookAt(0, 0, 5.5);
        board.scale.setScalar(0.01);
        boardsContainer.add(board);
        animatedBoards.push({ group: board, delay: index * 0.08, targetScale: 1 });
      });
    }

    function buildCareerBoard(careerData, avisos) {
      const width = 9.4;
      const height = 5.1;
      const wall = new THREE.Group();
      wall.position.set(0, 0, -2.5);

      const frameMaterial = new THREE.MeshStandardMaterial({ color: "#314a36", roughness: 0.4, metalness: 0.75 });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, height + 0.4, 0.25), frameMaterial);
      frame.position.y = height / 2 + 0.9;
      frame.castShadow = true;
      frame.receiveShadow = true;
      wall.add(frame);

      const surface = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({ color: COLORES.superficie, roughness: 0.66, metalness: 0.15 }),
      );
      surface.position.set(0, height / 2 + 0.9, 0.14);
      wall.add(surface);

      const header = new THREE.Mesh(
        new THREE.PlaneGeometry(width - 0.3, 1.15),
        new THREE.MeshBasicMaterial({ map: texturaCabecera(careerData) }),
      );
      header.position.set(0, height + 0.15, 0.16);
      wall.add(header);

      [-3.8, 3.8].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1, 16), frameMaterial);
        leg.position.set(x, 0.5, 0);
        wall.add(leg);
      });

      const widthCard = 1.9;
      const heightCard = 1.05;
      const gapX = 0.18;
      const gapY = 0.12;
      avisos.slice(0, MAX_AVISOS_TABLERO).forEach((aviso, index) => {
        const row = Math.floor(index / 4);
        const column = index % 4;
        const itemsInRow = Math.min(4, avisos.length - row * 4);
        const rowWidth = itemsInRow * widthCard + (itemsInRow - 1) * gapX;
        const card = new THREE.Group();
        card.position.set(
          -rowWidth / 2 + widthCard / 2 + column * (widthCard + gapX),
          4 - row * (heightCard + gapY),
          0.22,
        );
        card.rotation.z = ((index % 3) - 1) * 0.018;

        const accentColor = colorCategoria(aviso);
        const pinMaterial = new THREE.MeshStandardMaterial({
          color: COLORES.oro,
          emissive: COLORES.oro,
          emissiveIntensity: 0.4,
          metalness: 0.65,
          roughness: 0.25,
        });
        const cardGlow = new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: accentColor,
          emissiveIntensity: 0.18,
          roughness: 0.3,
        });
        card.add(new THREE.Mesh(new THREE.BoxGeometry(widthCard + 0.08, heightCard + 0.08, 0.05), cardGlow));

        const front = new THREE.Mesh(
          new THREE.PlaneGeometry(widthCard, heightCard),
          new THREE.MeshStandardMaterial({ map: texturaAviso(aviso), roughness: 0.35 }),
        );
        front.position.z = 0.035;
        front.userData = {
          type: "NOTICE",
          notice: aviso,
          glowMat: cardGlow,
          parentGroup: card,
          title: aviso.titulo,
          kicker: `${aviso.categoria?.nombre || "Aviso"} · ${fechaCorta(aviso)}`,
          subtitle: "Haz clic para leer el comunicado completo",
          color: accentColor,
        };
        card.add(front);
        interactiveMeshes.push(front);

        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), pinMaterial);
        pin.position.set(0, heightCard / 2 - 0.06, 0.07);
        card.add(pin);
        wall.add(card);
      });

      wall.scale.setScalar(0.01);
      boardsContainer.add(wall);
      animatedBoards.push({ group: wall, delay: 0, targetScale: 1 });
    }

    function rebuild(levelData) {
      clearBoards();
      if (levelData.level === "CARRERA") buildCareerBoard(levelData.career, levelData.notices);
      else buildSummaryBoards(levelData.boards);
    }

    function animateCameraToPreset(levelName, boardCount = 0) {
      cameraGoal.animating = true;
      if (levelName !== "CARRERA" && boardCount > 5) {
        const targetZ = -2.5;
        const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
        const halfFovHorizontal = Math.atan(
          Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect,
        );
        const halfWidth = ((boardCount - 1) * (ANCHO_TABLERO_RESUMEN + SEPARACION_MINIMA_TABLEROS)) / 2
          + ANCHO_TABLERO_RESUMEN / 2 + 0.7;
        const distance = Math.max(14.5, (halfWidth / Math.tan(halfFovHorizontal)) * 1.4);
        cameraGoal.pos.set(0, 6.2, targetZ + distance);
        cameraGoal.target.set(0, 2.3, targetZ);
        controls.maxDistance = Math.max(30, distance + 6);
      } else if (levelName === "CAMPUS") {
        controls.maxDistance = 30;
        cameraGoal.pos.set(0, 6.2, 13.5);
        cameraGoal.target.set(0, 2.3, -2.5);
      } else if (levelName === "SEDE") {
        controls.maxDistance = 30;
        cameraGoal.pos.set(0, 5.8, 13);
        cameraGoal.target.set(0, 2.3, -2.5);
      } else if (levelName === "FACULTAD") {
        controls.maxDistance = 30;
        cameraGoal.pos.set(0, 5.4, 12.2);
        cameraGoal.target.set(0, 2.3, -2.5);
      } else {
        controls.maxDistance = 30;
        cameraGoal.pos.set(0, 3.6, 7.6);
        cameraGoal.target.set(0, 3.2, -2.5);
      }
    }

    function resetCamera() {
      animateCameraToPreset(controllerRef.current?.level || "CAMPUS");
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredObject = null;
    let pointerStart = null;

    function setPointer(event) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function clearHover() {
      if (!hoveredObject) return;
      if (hoveredObject.userData.glowMat) {
        hoveredObject.userData.glowMat.emissiveIntensity =
          hoveredObject.userData.type === "NOTICE" ? 0.18 : 0.4;
      }
      hoveredObject = null;
      renderer.domElement.style.cursor = "grab";
      callbacksRef.current.onHover?.(null);
    }

    function intersections(event) {
      setPointer(event);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(interactiveMeshes, false);
    }

    function pointerMove(event) {
      const hits = intersections(event);
      const hit = hits[0]?.object || null;
      if (!hit) {
        clearHover();
        return;
      }
      if (hoveredObject !== hit) {
        if (hoveredObject?.userData.glowMat) {
          hoveredObject.userData.glowMat.emissiveIntensity =
            hoveredObject.userData.type === "NOTICE" ? 0.18 : 0.4;
        }
        hoveredObject = hit;
        if (hit.userData.glowMat) hit.userData.glowMat.emissiveIntensity = 0.72;
        renderer.domElement.style.cursor = "pointer";
        callbacksRef.current.onHover?.({
          data: hit.userData,
          x: event.clientX,
          y: event.clientY,
        });
      }
    }

    function handlePointerDown(event) {
      pointerStart = { x: event.clientX, y: event.clientY };
    }

    function pointerUp(event) {
      if (!pointerStart || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6) {
        pointerStart = null;
        return;
      }
      pointerStart = null;
      const hit = intersections(event)[0]?.object;
      if (!hit) return;
      const data = hit.userData;
      clearHover();
      if (data.type === "NOTICE") callbacksRef.current.onOpenNotice?.(data.notice);
      else callbacksRef.current.onSelect?.(data);
    }

    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointerleave", clearHover);
    window.addEventListener("campus3d-reset-camera", resetCamera);

    const resizeObserver = new ResizeObserver(() => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resizeObserver.observe(container);

    controllerRef.current = { rebuild, animateCameraToPreset, setTheme: setSceneTheme };
    let animationFrame = 0;
    const clock = new THREE.Clock();
    function animate() {
      animationFrame = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();
      if (cameraGoal.animating) {
        camera.position.lerp(cameraGoal.pos, 1 - Math.exp(-4.2 * delta));
        controls.target.lerp(cameraGoal.target, 1 - Math.exp(-4.8 * delta));
        if (camera.position.distanceTo(cameraGoal.pos) < 0.04 && controls.target.distanceTo(cameraGoal.target) < 0.04) {
          cameraGoal.animating = false;
        }
      }
      animatedBoards.forEach((item) => {
        if (elapsed < item.delay) return;
        const scale = THREE.MathUtils.lerp(item.group.scale.x, item.targetScale, 1 - Math.exp(-8 * delta));
        item.group.scale.setScalar(scale);
      });
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointerleave", clearHover);
      window.removeEventListener("campus3d-reset-camera", resetCamera);
      clearBoards();
      scene.traverse((objeto) => {
        if (objeto.parent !== scene) return;
        liberarObjeto(objeto);
      });
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setTheme(lightMode);
  }, [lightMode]);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    controller.level = level;
    controller.rebuild({ level, boards, notices, career });
    controller.animateCameraToPreset(level, boards.length);
  }, [level, boards, notices, career]);

  return <div ref={containerRef} className="campus3d-canvas" aria-hidden="true" />;
}

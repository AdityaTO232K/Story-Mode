let useEffect;
let useRef;
let useState;
let h;
const SAVE_KEY = "shadow-heist-city-undercover-save-v2";
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const objectives = [
  ["entry", "Enter the museum atrium"],
  ["disable", "Disable the camera network"],
  ["keycard", "Recover the curator keycard"],
  ["diamond", "Steal the Azure Diamond"],
  ["escape", "Escape through the rooftop"],
];

const defaultSave = {
  completed: false,
  bestRating: null,
  settings: { bloom: true, fog: true, sensitivity: 1 },
};

function loadSave() {
  try {
    return { ...defaultSave, ...(JSON.parse(localStorage.getItem(SAVE_KEY)) || {}) };
  } catch {
    return defaultSave;
  }
}

function storeSave(save) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

function App() {
  const [screen, setScreen] = useState("menu");
  const [save, setSave] = useState(loadSave);
  const [modal, setModal] = useState(null);
  const [game, setGame] = useState(freshGame());

  function freshGame() {
    return {
      objectives: {},
      stealth: 0,
      cash: 0,
      files: 0,
      keycards: 0,
      gadgets: 1,
      seconds: 0,
      rating: null,
      alert: false,
      dialogue: {
        speaker: "Handler Voss",
        text: "Night rain, closed museum, priceless diamond. Keep your shadow small.",
      },
    };
  }

  function completeObjective(id) {
    setGame((g) => {
      if (g.objectives[id]) return g;
      const nextObjectives = { ...g.objectives, [id]: true };
      const done = objectives.every(([oid]) => nextObjectives[oid]);
      if (done) {
        const rating = g.stealth < 20 && g.seconds < 360 ? "S" : g.stealth < 55 ? "A" : "B";
        const nextSave = { ...save, completed: true, bestRating: save.bestRating || rating };
        setSave(nextSave);
        storeSave(nextSave);
        setScreen("complete");
        return { ...g, objectives: nextObjectives, rating };
      }
      return { ...g, objectives: nextObjectives };
    });
  }

  function startMission() {
    setGame({
      ...freshGame(),
      dialogue: {
        speaker: "Handler Voss",
        text: "Slip through the service lane. Cameras first, diamond second, rooftop last.",
      },
    });
    setModal(null);
    setScreen("game");
  }

  function updateSetting(key, value) {
    const next = { ...save, settings: { ...save.settings, [key]: value } };
    setSave(next);
    storeSave(next);
  }

  return h(
    "main",
    { className: "game-shell scanlines" },
    screen === "game" &&
      h(GameScene, {
        settings: save.settings,
        game,
        setGame,
        setModal,
        completeObjective,
      }),
    screen === "menu" && h(MainMenu, { save, startMission, setScreen }),
    screen === "missions" && h(MissionSelect, { save, startMission, setScreen }),
    screen === "settings" && h(Settings, { save, updateSetting, setScreen }),
    screen === "game" && h(HUD, { game, setScreen, setModal }),
    screen === "complete" && h(MissionComplete, { game, save, startMission, setScreen }),
    modal && h(MiniGame, { type: modal, close: () => setModal(null), setGame, completeObjective }),
  );
}

function MainMenu({ save, startMission, setScreen }) {
  return h(
    "section",
    { className: "absolute inset-0 overflow-hidden" },
    h(MenuScene),
    h(
      "div",
      { className: "relative z-10 flex h-full items-center px-6 py-8 sm:px-12 lg:px-20" },
      h(
        "div",
        { className: "max-w-2xl" },
        h("p", { className: "mb-4 font-display text-sm uppercase tracking-[0.45em] text-neon-cyan" }, "Classified Story Operation"),
        h(
          "h1",
          { className: "neon-title font-display text-5xl font-black leading-tight sm:text-7xl lg:text-8xl" },
          "Shadow Heist",
          h("span", { className: "block text-3xl text-neon-magenta sm:text-5xl" }, "City Undercover"),
        ),
        h(
          "p",
          { className: "mt-6 max-w-xl text-base leading-7 text-slate-200 sm:text-lg" },
          "Infiltrate a rain-soaked neon city, outsmart security systems, and vanish before the skyline wakes up.",
        ),
        h(
          "div",
          { className: "mt-9 grid max-w-sm gap-3" },
          menuButton("Start Story", startMission),
          menuButton("Mission Select", () => setScreen("missions")),
          menuButton("Settings", () => setScreen("settings")),
        ),
        h(
          "div",
          { className: "mt-6 flex flex-wrap gap-3 text-xs uppercase tracking-[0.18em] text-slate-300" },
          h("span", { className: "glass rounded px-3 py-2" }, `Autosave ${save.completed ? "Synced" : "Ready"}`),
          h("span", { className: "glass rounded px-3 py-2" }, `Best Rating ${save.bestRating || "--"}`),
        ),
      ),
    ),
    h("span", { className: "corner-mark tl" }),
    h("span", { className: "corner-mark br" }),
  );
}

function menuButton(label, onClick) {
  return h(
    "button",
    { className: "neon-button rounded-md px-6 py-3 text-left font-bold uppercase tracking-[0.18em]", onClick },
    label,
  );
}

function Overlay({ title, back, children }) {
  return h(
    "section",
    { className: "absolute inset-0 z-30 grid place-items-center p-5" },
    h(MenuScene, { soft: true }),
    h(
      "div",
      { className: "glass relative z-10 w-full max-w-4xl rounded-xl p-6 sm:p-8" },
      h(
        "div",
        { className: "mb-6 flex items-center justify-between gap-4" },
        h("h2", { className: "font-display text-3xl text-neon-cyan sm:text-4xl" }, title),
        h("button", { className: "icon-button rounded-md", onClick: back, "aria-label": "Back" }, "X"),
      ),
      children,
    ),
  );
}

function MissionSelect({ save, startMission, setScreen }) {
  return h(
    Overlay,
    { title: "Mission Select", back: () => setScreen("menu") },
    h(
      "div",
      { className: "grid gap-4 md:grid-cols-2" },
      h(
        "button",
        { onClick: startMission, className: "glass rounded-lg p-5 text-left transition hover:border-neon-cyan" },
        h("div", { className: "font-display text-2xl text-neon-cyan" }, "Museum Break-In"),
        h("p", { className: "mt-3 text-sm leading-6 text-slate-300" }, "Enter the museum, disable cameras, steal the diamond, and escape to the rooftop."),
        h("div", { className: "mt-4 text-xs uppercase tracking-[0.22em] text-neon-mint" }, "Playable"),
      ),
      h(
        "div",
        { className: "glass rounded-lg p-5 opacity-65" },
        h("div", { className: "font-display text-2xl text-slate-300" }, "Harbor Ghost"),
        h("p", { className: "mt-3 text-sm leading-6 text-slate-400" }, "A future cargo yard operation unlocks after the museum file is decrypted."),
        h("div", { className: "mt-4 text-xs uppercase tracking-[0.22em] text-slate-500" }, "Locked"),
      ),
    ),
    h("p", { className: "mt-5 text-sm text-slate-400" }, save.completed ? "Progress: Museum route cleared." : "Progress: Museum operation pending."),
  );
}

function Settings({ save, updateSetting, setScreen }) {
  return h(
    Overlay,
    { title: "Settings", back: () => setScreen("menu") },
    h(
      "div",
      { className: "grid gap-4" },
      toggle("Bloom Lighting", save.settings.bloom, (v) => updateSetting("bloom", v)),
      toggle("Cinematic Fog", save.settings.fog, (v) => updateSetting("fog", v)),
      h(
        "label",
        { className: "glass flex items-center justify-between gap-4 rounded-lg p-4" },
        h("span", null, h("span", { className: "block font-bold" }, "Camera Sensitivity"), h("span", { className: "text-sm text-slate-400" }, "Adjust third-person orbit response.")),
        h("input", {
          className: "w-36 accent-cyan-300",
          type: "range",
          min: "0.5",
          max: "1.8",
          step: "0.1",
          value: save.settings.sensitivity,
          onChange: (e) => updateSetting("sensitivity", Number(e.target.value)),
        }),
      ),
    ),
  );
}

function toggle(label, value, onChange) {
  return h(
    "label",
    { className: "glass flex items-center justify-between rounded-lg p-4" },
    h("span", { className: "font-bold" }, label),
    h("input", { className: "h-5 w-5 accent-cyan-300", type: "checkbox", checked: value, onChange: (e) => onChange(e.target.checked) }),
  );
}

function HUD({ game, setScreen, setModal }) {
  const meterColor = game.stealth > 70 ? "var(--red)" : game.stealth > 35 ? "var(--amber)" : "var(--cyan)";
  return h(
    "div",
    { className: "pointer-events-none absolute inset-0 z-20 p-3 sm:p-5" },
    h(
      "div",
      { className: "hud-stack flex h-full flex-col justify-between gap-3" },
      h(
        "div",
        { className: "flex items-start justify-between gap-3" },
        h(
          "div",
          { className: "hud-panel max-w-sm rounded-lg p-4" },
          h("div", { className: "font-display text-lg text-neon-cyan" }, "Museum Break-In"),
          h(
            "div",
            { className: "mt-3 space-y-2 text-sm" },
            objectives.map(([id, label]) =>
              h("div", { key: id, className: game.objectives[id] ? "objective-done" : "" }, `${game.objectives[id] ? "[OK]" : "[ ]"} ${label}`),
            ),
          ),
        ),
        h(
          "div",
          { className: "hud-panel w-64 rounded-lg p-4" },
          h("div", { className: "flex items-center justify-between text-xs uppercase tracking-[0.22em] text-slate-300" }, h("span", null, "Detection"), h("span", null, `${Math.round(game.stealth)}%`)),
          h("div", { className: "meter mt-2 rounded-full" }, h("span", { style: { width: `${game.stealth}%`, background: meterColor } })),
          h("div", { className: "mt-3 grid grid-cols-4 gap-2 text-center text-xs" }, h("span", null, `Cash\n$${game.cash}`), h("span", null, `Files\n${game.files}`), h("span", null, `Cards\n${game.keycards}`), h("span", null, `Kit\n${game.gadgets}`)),
        ),
      ),
      h(
        "div",
        { className: "flex items-end justify-between gap-3" },
        h(
          "div",
          { className: "hud-panel max-w-xl rounded-lg p-4" },
          h("div", { className: "dialogue-name font-display text-xs uppercase" }, game.dialogue.speaker),
          h("div", { className: "mt-1 text-sm text-slate-100" }, game.dialogue.text),
        ),
        h(
          "div",
          { className: "pointer-events-auto flex gap-2" },
          smallButton("Hack", () => setModal("hack")),
          smallButton("Pick", () => setModal("lock")),
          smallButton("Menu", () => setScreen("menu")),
        ),
      ),
    ),
    h("div", { className: "desktop-only pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 rounded bg-black/45 px-4 py-2 text-xs uppercase tracking-[0.18em] text-slate-300" }, "WASD Move | Mouse Drag Look | E Interact | Shift Sprint"),
    h(MobileControls),
  );
}

function smallButton(label, onClick) {
  return h("button", { className: "neon-button rounded-md px-4 py-2 text-xs font-bold uppercase tracking-[0.18em]", onClick }, label);
}

function MobileControls() {
  const press = (key, down) => window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { key, bubbles: true }));
  const pad = (key, label, className) =>
    h(
      "button",
      {
        className: `mobile-pad pointer-events-auto rounded-md border border-cyan-200/25 bg-slate-950/70 text-sm font-black text-cyan-100 shadow-lg ${className}`,
        onPointerDown: () => press(key, true),
        onPointerUp: () => press(key, false),
        onPointerLeave: () => press(key, false),
      },
      label,
    );
  return h(
    "div",
    { className: "pointer-events-none absolute inset-x-3 bottom-28 flex items-end justify-between sm:hidden" },
    h("div", { className: "grid w-36 grid-cols-3 gap-2" }, h("span"), pad("w", "UP", "h-11"), h("span"), pad("a", "LT", "h-11"), pad("s", "DN", "h-11"), pad("d", "RT", "h-11")),
    h("div", { className: "grid gap-2" }, pad("e", "ACT", "h-12 w-16"), pad("Shift", "RUN", "h-12 w-16")),
  );
}

function MissionComplete({ game, save, startMission, setScreen }) {
  return h(
    "section",
    { className: "absolute inset-0 z-40 grid place-items-center p-5" },
    h(MenuScene, { soft: true }),
    h(
      "div",
      { className: "glass w-full max-w-2xl rounded-xl p-7 text-center" },
      h("p", { className: "font-display text-sm uppercase tracking-[0.4em] text-neon-mint" }, "Operation Cleared"),
      h("h2", { className: "neon-title mt-3 font-display text-5xl" }, `Rating ${game.rating || save.bestRating || "A"}`),
      h("p", { className: "mt-4 text-slate-300" }, "The Azure Diamond is gone, the roofline is clear, and the city believes the museum is still sleeping."),
      h("div", { className: "mt-7 flex justify-center gap-3" }, menuButton("Replay", startMission), menuButton("Main Menu", () => setScreen("menu"))),
    ),
  );
}

function MiniGame({ type, close, setGame, completeObjective }) {
  const [active, setActive] = useState([]);
  const target = type === "hack" ? [2, 7, 12, 17, 22] : [6, 8, 12, 16, 18];
  const won = target.every((n) => active.includes(n));
  useEffect(() => {
    if (!won) return;
    const timer = setTimeout(() => {
      setGame((g) => ({
        ...g,
        gadgets: type === "lock" ? g.gadgets + 1 : g.gadgets,
        dialogue: {
          speaker: type === "hack" ? "Nyx" : "Handler Voss",
          text: type === "hack" ? "Camera grid looped. You have a quiet window." : "Clean lockpick. Keep the keycard close.",
        },
      }));
      if (type === "hack") completeObjective("disable");
      close();
    }, 500);
    return () => clearTimeout(timer);
  }, [won]);
  return h(
    "div",
    { className: "modal-backdrop" },
    h(
      "div",
      { className: "glass w-full max-w-md rounded-xl p-6" },
      h("div", { className: "mb-5 flex items-center justify-between" }, h("h3", { className: "font-display text-2xl text-neon-cyan" }, type === "hack" ? "Camera Hack" : "Lockpick Bypass"), h("button", { className: "icon-button rounded", onClick: close }, "X")),
      h(
        "div",
        { className: "mini-grid" },
        Array.from({ length: 25 }).map((_, i) =>
          h("button", {
            key: i,
            className: `node-cell rounded ${active.includes(i) ? "active" : ""} ${target.includes(i) ? "locked" : ""}`,
            onClick: () => setActive((list) => (list.includes(i) ? list.filter((n) => n !== i) : [...list, i])),
          }),
        ),
      ),
      h("p", { className: "mt-4 text-sm text-slate-300" }, won ? "Bypass accepted." : "Tap nodes to match the highlighted circuit pattern."),
    ),
  );
}

function MenuScene({ soft = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    return buildMenuScene(ref.current, soft);
  }, [soft]);
  return h("div", { className: "three-stage", ref });
}

function GameScene({ settings, game, setGame, setModal, completeObjective }) {
  const ref = useRef(null);
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  useEffect(() => {
    if (!ref.current) return;
    return buildPlayableScene(ref.current, { settings, setGame, setModal, completeObjective, gameRef });
  }, [settings.fog, settings.sensitivity]);
  return h("div", { className: "three-stage", ref });
}

function createRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);
  return renderer;
}

function buildMenuScene(container, soft) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050814, soft ? 0.025 : 0.018);
  const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 220);
  camera.position.set(15, 13, 30);
  const renderer = createRenderer(container);
  scene.add(new THREE.HemisphereLight(0x6feaff, 0x050510, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(8, 18, 8);
  scene.add(sun);
  addCity(scene, true);
  let raf;
  const clock = new THREE.Clock();
  function animate() {
    const t = clock.getElapsedTime();
    camera.position.x = Math.sin(t * 0.12) * 8 + 14;
    camera.lookAt(0, 5, 0);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(animate);
  }
  animate();
  const resize = () => resizeRenderer(container, camera, renderer);
  window.addEventListener("resize", resize);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    renderer.dispose();
    container.replaceChildren();
  };
}

function buildPlayableScene(container, { settings, setGame, setModal, completeObjective, gameRef }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02050c);
  if (settings.fog) scene.fog = new THREE.FogExp2(0x07101f, 0.018);
  const camera = new THREE.PerspectiveCamera(62, container.clientWidth / container.clientHeight, 0.1, 260);
  const renderer = createRenderer(container);
  scene.add(new THREE.HemisphereLight(0x8ff8ff, 0x060713, 0.8));
  const key = new THREE.DirectionalLight(0xe8f8ff, 2.2);
  key.position.set(-12, 26, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);

  addCity(scene, false);
  const museum = addMuseum(scene);
  const player = addPlayer(scene);
  const guards = addGuards(scene);
  const cameras = addSecurityCameras(scene);
  const lasers = addLasers(scene);
  const pickups = addPickups(scene);
  const keys = new Set();
  const pointer = { down: false, x: 0, yaw: 0.65 };
  const state = { canInteract: null, finishedEntry: false, rooftop: false };
  const clock = new THREE.Clock();

  const keyDown = (e) => {
    keys.add(e.key.toLowerCase());
    if (e.key.toLowerCase() === "e" && state.canInteract) interact(state.canInteract);
  };
  const keyUp = (e) => keys.delete(e.key.toLowerCase());
  const pointerDown = (e) => {
    pointer.down = true;
    pointer.x = e.clientX;
  };
  const pointerMove = (e) => {
    if (!pointer.down) return;
    pointer.yaw -= (e.clientX - pointer.x) * 0.004 * settings.sensitivity;
    pointer.x = e.clientX;
  };
  const pointerUp = () => (pointer.down = false);

  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  container.addEventListener("pointerdown", pointerDown);
  window.addEventListener("pointermove", pointerMove);
  window.addEventListener("pointerup", pointerUp);

  function interact(target) {
    if (target.kind === "terminal") setModal("hack");
    if (target.kind === "lock") setModal("lock");
    if (target.kind === "diamond") {
      target.mesh.visible = false;
      completeObjective("diamond");
      setGame((g) => ({ ...g, dialogue: { speaker: "Handler Voss", text: "Diamond secured. Rooftop route now." } }));
    }
  }

  function updatePlayer(dt) {
    const forward = new THREE.Vector3(Math.sin(pointer.yaw), 0, Math.cos(pointer.yaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);
    const move = new THREE.Vector3();
    if (keys.has("w") || keys.has("arrowup")) move.add(forward);
    if (keys.has("s") || keys.has("arrowdown")) move.sub(forward);
    if (keys.has("a") || keys.has("arrowleft")) move.sub(right);
    if (keys.has("d") || keys.has("arrowright")) move.add(right);
    if (move.lengthSq() > 0) {
      const sprint = keys.has("shift") ? 1.65 : 1;
      move.normalize().multiplyScalar(10 * sprint * dt);
      player.group.position.add(move);
      player.group.position.x = clamp(player.group.position.x, -34, 44);
      player.group.position.z = clamp(player.group.position.z, -45, 38);
      player.group.rotation.y = Math.atan2(move.x, move.z);
      player.coat.rotation.x = Math.sin(clock.elapsedTime * 14) * 0.08;
    }
  }

  function updateGuards(dt) {
    guards.forEach((guard) => {
      const point = guard.path[guard.index];
      const direction = new THREE.Vector3(point.x - guard.group.position.x, 0, point.z - guard.group.position.z);
      if (direction.length() < 0.8) guard.index = (guard.index + 1) % guard.path.length;
      else {
        direction.normalize();
        guard.group.position.add(direction.multiplyScalar(guard.speed * dt));
        guard.group.rotation.y = Math.atan2(direction.x, direction.z);
      }
    });
  }

  function updateDetection(dt) {
    let spotted = false;
    guards.forEach((guard) => {
      const d = dist2(player.group.position, guard.group.position);
      const toPlayer = new THREE.Vector3(player.group.position.x - guard.group.position.x, 0, player.group.position.z - guard.group.position.z).normalize();
      const facing = new THREE.Vector3(Math.sin(guard.group.rotation.y), 0, Math.cos(guard.group.rotation.y));
      if (d < 13 && facing.dot(toPlayer) > 0.35) spotted = true;
    });
    cameras.forEach((cam) => {
      const d = dist2(player.group.position, cam.mesh.position);
      const angle = Math.atan2(player.group.position.x - cam.mesh.position.x, player.group.position.z - cam.mesh.position.z);
      const delta = Math.abs(Math.atan2(Math.sin(angle - cam.baseRot), Math.cos(angle - cam.baseRot)));
      if (d < 17 && delta < 0.55 && !gameRef.current.objectives.disable) spotted = true;
    });
    lasers.forEach((laser) => {
      if (Math.abs(player.group.position.z - laser.z) < 0.8 && player.group.position.x > laser.min && player.group.position.x < laser.max) spotted = true;
    });
    setGame((g) => {
      const next = clamp(g.stealth + (spotted ? 28 * dt : -9 * dt), 0, 100);
      const alert = next > 65;
      return {
        ...g,
        stealth: next,
        alert,
        seconds: g.seconds + dt,
        dialogue: alert && !g.alert ? { speaker: "Nyx", text: "You are hot on their grid. Break line of sight before it locks." } : g.dialogue,
      };
    });
  }

  function updatePickups() {
    pickups.forEach((item) => {
      if (!item.mesh.visible) return;
      item.mesh.rotation.y += 0.025;
      if (dist2(player.group.position, item.mesh.position) < 2.2) {
        item.mesh.visible = false;
        setGame((g) => ({
          ...g,
          cash: g.cash + (item.kind === "cash" ? 500 : 0),
          files: g.files + (item.kind === "file" ? 1 : 0),
          keycards: g.keycards + (item.kind === "keycard" ? 1 : 0),
          gadgets: g.gadgets + (item.kind === "gadget" ? 1 : 0),
          dialogue: { speaker: "Handler Voss", text: `${item.label} acquired.` },
        }));
        if (item.kind === "keycard") completeObjective("keycard");
      }
    });
  }

  function updateObjectives() {
    const p = player.group.position;
    if (!state.finishedEntry && p.z < 14) {
      state.finishedEntry = true;
      completeObjective("entry");
      setGame((g) => ({ ...g, dialogue: { speaker: "Nyx", text: "Atrium breached. Terminal is west balcony, diamond is in the glass vault." } }));
    }
    state.canInteract = null;
    museum.interactives.forEach((target) => {
      if (target.mesh.visible !== false && dist2(player.group.position, target.mesh.position) < target.radius) {
        state.canInteract = target;
        setGame((g) => ({ ...g, dialogue: { speaker: "Action", text: `Press E to ${target.prompt}.` } }));
      }
    });
    if (!state.rooftop && p.z < -35 && p.x > 25 && gameRef.current.objectives.diamond) {
      state.rooftop = true;
      setGame((g) => ({ ...g, dialogue: { speaker: "Handler Voss", text: "Extraction drone on approach. Jump the roofline." } }));
      setTimeout(() => completeObjective("escape"), 900);
    }
  }

  function updateCamera() {
    const p = player.group.position;
    const offset = new THREE.Vector3(Math.sin(pointer.yaw + Math.PI) * 11, 7, Math.cos(pointer.yaw + Math.PI) * 11);
    camera.position.lerp(new THREE.Vector3(p.x + offset.x, p.y + offset.y + 2, p.z + offset.z), 0.13);
    camera.lookAt(p.x, p.y + 2.2, p.z);
  }

  let raf;
  function animate() {
    const dt = Math.min(clock.getDelta(), 0.033);
    updatePlayer(dt);
    updateGuards(dt);
    updateDetection(dt);
    updatePickups();
    updateObjectives();
    updateCamera();
    museum.neonPulse.forEach((mat, index) => {
      mat.emissiveIntensity = 1.2 + Math.sin(clock.elapsedTime * 2 + index) * 0.35;
    });
    renderer.render(scene, camera);
    raf = requestAnimationFrame(animate);
  }
  animate();
  const resize = () => resizeRenderer(container, camera, renderer);
  window.addEventListener("resize", resize);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    window.removeEventListener("keydown", keyDown);
    window.removeEventListener("keyup", keyUp);
    window.removeEventListener("pointermove", pointerMove);
    window.removeEventListener("pointerup", pointerUp);
    renderer.dispose();
    container.replaceChildren();
  };
}

function resizeRenderer(container, camera, renderer) {
  const w = container.clientWidth || window.innerWidth;
  const hgt = container.clientHeight || window.innerHeight;
  camera.aspect = w / hgt;
  camera.updateProjectionMatrix();
  renderer.setSize(w, hgt);
}

function addCity(scene, menu) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: 0x060a12, roughness: 0.22, metalness: 0.45 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const colors = [0x38f8ff, 0xff3df2, 0xffd166, 0x61ffb3];
  for (let i = 0; i < 70; i++) {
    const hgt = 6 + Math.random() * (menu ? 36 : 26);
    const b = new THREE.Mesh(new THREE.BoxGeometry(3 + Math.random() * 8, hgt, 3 + Math.random() * 8), new THREE.MeshStandardMaterial({ color: 0x091121, roughness: 0.36, metalness: 0.62 }));
    const ring = i % 2 ? 1 : -1;
    b.position.set((Math.random() - 0.5) * 140, hgt / 2, ring * (36 + Math.random() * 48));
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);
    const signMat = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], emissive: colors[i % colors.length], emissiveIntensity: 1.6 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.08, hgt * 0.45, 1.2), signMat);
    sign.position.set(b.position.x + 1.55, hgt * 0.58, b.position.z);
    scene.add(sign);
  }
}

function addMuseum(scene) {
  const neonPulse = [];
  const interactives = [];
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28, metalness: 0.38 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(74, 0.4, 84), new THREE.MeshStandardMaterial({ color: 0x141b26, roughness: 0.18, metalness: 0.72 }));
  floor.position.set(5, 0.15, -4);
  floor.receiveShadow = true;
  scene.add(floor);
  [[5, 3.5, 38, 74, 7, 1], [5, 3.5, -46, 74, 7, 1], [-32, 3.5, -4, 1, 7, 84], [42, 3.5, -4, 1, 7, 84]].forEach(([x, y, z, w, hh, d]) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), wallMat);
    wall.position.set(x, y, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
  });
  for (let i = 0; i < 9; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x38f8ff, emissive: 0x38f8ff, emissiveIntensity: 1.4 });
    neonPulse.push(mat);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.08, 0.18), mat);
    strip.position.set(-24 + i * 7, 0.48, 16);
    scene.add(strip);
  }
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x78ecff, transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.1 });
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 4, 48), glassMat);
  vault.position.set(12, 2.2, -18);
  scene.add(vault);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(1.4), new THREE.MeshStandardMaterial({ color: 0xa9fbff, emissive: 0x38f8ff, emissiveIntensity: 2.4, roughness: 0.06 }));
  diamond.position.set(12, 3.1, -18);
  diamond.castShadow = true;
  scene.add(diamond);
  interactives.push({ kind: "diamond", mesh: diamond, radius: 5, prompt: "steal the Azure Diamond" });
  const terminal = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 1.2), new THREE.MeshStandardMaterial({ color: 0x0b1422, emissive: 0x006b74, emissiveIntensity: 0.8 }));
  terminal.position.set(-23, 1, -9);
  scene.add(terminal);
  interactives.push({ kind: "terminal", mesh: terminal, radius: 4, prompt: "hack the camera network" });
  const lock = new THREE.Mesh(new THREE.BoxGeometry(2, 2.8, 0.5), new THREE.MeshStandardMaterial({ color: 0x22152e, emissive: 0xff3df2, emissiveIntensity: 0.45 }));
  lock.position.set(31, 1.5, -37);
  scene.add(lock);
  interactives.push({ kind: "lock", mesh: lock, radius: 4, prompt: "pick the rooftop access lock" });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.2, metalness: 0.6 }));
  roof.position.set(33, 5.2, -41);
  scene.add(roof);
  return { neonPulse, interactives };
}

function addPlayer(scene) {
  const group = new THREE.Group();
  group.position.set(-18, 0.45, 30);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.38, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x38f8ff, emissive: 0x38f8ff, emissiveIntensity: 1.4 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.6, 8, 16), bodyMat);
  body.position.y = 1.25;
  body.castShadow = true;
  group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), bodyMat);
  head.position.y = 2.55;
  group.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.08), trimMat);
  visor.position.set(0, 2.58, 0.38);
  group.add(visor);
  const coat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.65, 0.14), bodyMat);
  coat.position.set(0, 0.95, -0.45);
  group.add(coat);
  scene.add(group);
  return { group, coat };
}

function addGuards(scene) {
  const guardMat = new THREE.MeshStandardMaterial({ color: 0x2a1020, emissive: 0x490018, emissiveIntensity: 0.28 });
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xff4d6d, transparent: true, opacity: 0.16, depthWrite: false });
  const paths = [
    [{ x: -8, z: 14 }, { x: 22, z: 14 }, { x: 22, z: -8 }, { x: -8, z: -8 }],
    [{ x: -22, z: -22 }, { x: 4, z: -30 }, { x: 26, z: -20 }],
    [{ x: 30, z: 24 }, { x: 34, z: -12 }, { x: 18, z: 18 }],
  ];
  return paths.map((path, i) => {
    const group = new THREE.Group();
    group.position.set(path[0].x, 0.5, path[0].z);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.48, 1.55, 8, 12), guardMat);
    body.position.y = 1.15;
    group.add(body);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 11, 28, 1, true), coneMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.18, 5.6);
    group.add(cone);
    scene.add(group);
    return { group, path, index: 1, speed: 3.4 + i * 0.25 };
  });
}

function addSecurityCameras(scene) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x101722, emissive: 0x38f8ff, emissiveIntensity: 0.55 });
  const coneMat = new THREE.MeshBasicMaterial({ color: 0x38f8ff, transparent: true, opacity: 0.13, depthWrite: false });
  return [[-20, 5.8, 24, Math.PI], [34, 5.8, 8, -2.4], [-24, 5.8, -28, 0.7]].map(([x, y, z, rot]) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 0.8), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rot;
    scene.add(mesh);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(6, 18, 32, 1, true), coneMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(x + Math.sin(rot) * 8.2, 1.1, z + Math.cos(rot) * 8.2);
    cone.rotation.y = rot;
    scene.add(cone);
    return { mesh, cone, baseRot: rot };
  });
}

function addLasers(scene) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xff3df2, emissive: 0xff3df2, emissiveIntensity: 2.6 });
  const defs = [{ z: 2, min: -30, max: 38 }, { z: -12, min: -14, max: 40 }, { z: -31, min: -30, max: 16 }];
  defs.forEach((l, index) => {
    for (let y = 1; y < 4; y += 1.1) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(l.max - l.min, 0.05, 0.05), mat);
      beam.position.set((l.min + l.max) / 2, y + index * 0.08, l.z);
      scene.add(beam);
    }
  });
  return defs;
}

function addPickups(scene) {
  const specs = [
    ["cash", "Cash bundle", -6, 1.1, 24, 0xffd166],
    ["file", "Blackmail file", -18, 1.1, -18, 0x61ffb3],
    ["keycard", "Curator keycard", 27, 1.1, 4, 0x38f8ff],
    ["gadget", "EMP gadget", 2, 1.1, -34, 0xff3df2],
  ];
  return specs.map(([kind, label, x, y, z, color]) => {
    const geo = kind === "keycard" ? new THREE.BoxGeometry(1.2, 0.08, 0.7) : new THREE.IcosahedronGeometry(0.72, 1);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4, roughness: 0.16, metalness: 0.25 }));
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return { kind, label, mesh };
  });
}

if (!window.React || !window.ReactDOM || !window.THREE) {
  runOfflineShadowHeist();
} else {
  ({ useEffect, useRef, useState } = React);
  h = React.createElement;
  ReactDOM.createRoot(document.getElementById("root")).render(h(App));
}

function runOfflineShadowHeist() {
  const root = document.getElementById("root");
  root.innerHTML = "";
  const app = document.createElement("div");
  app.className = "offline-root";
  app.innerHTML = `
    <canvas class="offline-canvas"></canvas>
    <div class="offline-ui"></div>
    <div class="offline-menu">
      <div class="offline-menu-box">
        <p class="offline-kicker">Offline WebGL-Free Build</p>
        <h1 class="offline-title">Shadow Heist<span>City Undercover</span></h1>
        <p class="offline-copy">Your browser blocked the CDN libraries, so this fallback runs completely from local files. It keeps the neon city, stealth mission, guards, cameras, lasers, hacking, diamond theft, and rooftop escape playable.</p>
        <div class="offline-actions">
          <button class="offline-button" data-action="start">Start Story</button>
          <button class="offline-button" data-action="missions">Mission Select</button>
          <button class="offline-button" data-action="settings">Settings</button>
        </div>
      </div>
    </div>
  `;
  root.appendChild(app);

  const canvas = app.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const ui = app.querySelector(".offline-ui");
  const menu = app.querySelector(".offline-menu");
  const keys = new Set();
  const state = {
    mode: "menu",
    yaw: 0.75,
    player: { x: -18, z: 30 },
    stealth: 0,
    cash: 0,
    files: 0,
    keycards: 0,
    gadgets: 1,
    objectives: {},
    dialogue: ["Handler Voss", "Slip through the service lane. Cameras first, diamond second, rooftop last."],
    interact: null,
    complete: false,
    time: 0,
    guards: [
      patrol([[-8, 14], [22, 14], [22, -8], [-8, -8]], 3.4),
      patrol([[-22, -22], [4, -30], [26, -20]], 3.7),
      patrol([[30, 24], [34, -12], [18, 18]], 3.9),
    ],
    pickups: [
      { kind: "cash", label: "Cash bundle", x: -6, z: 24, live: true },
      { kind: "file", label: "Blackmail file", x: -18, z: -18, live: true },
      { kind: "keycard", label: "Curator keycard", x: 27, z: 4, live: true },
      { kind: "gadget", label: "EMP gadget", x: 2, z: -34, live: true },
    ],
    cameras: [
      { x: -20, z: 24, rot: Math.PI },
      { x: 34, z: 8, rot: -2.4 },
      { x: -24, z: -28, rot: 0.7 },
    ],
    lasers: [
      { z: 2, min: -30, max: 38 },
      { z: -12, min: -14, max: 40 },
      { z: -31, min: -30, max: 16 },
    ],
  };

  function patrol(points, speed) {
    return { x: points[0][0], z: points[0][1], path: points, index: 1, speed, rot: 0 };
  }

  app.addEventListener("click", (event) => {
    const action = event.target.dataset.action;
    if (action === "start") start();
    if (action === "missions") showInfo("Mission Select", "Museum Break-In is ready. More operations unlock after the Azure Diamond job.");
    if (action === "settings") showInfo("Settings", "This offline build auto-tunes for Chrome. Use WASD, Shift, mouse drag, and E.");
    if (action === "close-modal") closeModal();
    if (action === "hack") completeHack();
    if (action === "lock") completeLock();
  });

  window.addEventListener("keydown", (e) => {
    keys.add(e.key.toLowerCase());
    if (e.key.toLowerCase() === "e") useInteract();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  let dragging = false;
  let lastX = 0;
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
  });
  window.addEventListener("pointerup", () => (dragging = false));
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    state.yaw -= (e.clientX - lastX) * 0.004;
    lastX = e.clientX;
  });

  function start() {
    state.mode = "game";
    menu.style.display = "none";
    state.dialogue = ["Handler Voss", "Museum Break-In live. Avoid guards, disable cameras, steal the diamond, escape rooftop."];
    renderUI();
  }

  function showInfo(title, text) {
    ui.insertAdjacentHTML(
      "beforeend",
      `<div class="offline-modal"><div class="offline-panel offline-mini"><h2>${title}</h2><p>${text}</p><button class="offline-button" data-action="close-modal">Close</button></div></div>`,
    );
  }

  function closeModal() {
    const modal = ui.querySelector(".offline-modal");
    if (modal) modal.remove();
  }

  function completeHack() {
    state.objectives.disable = true;
    state.dialogue = ["Nyx", "Camera grid looped. You have a quiet window."];
    closeModal();
    renderUI();
  }

  function completeLock() {
    state.gadgets += 1;
    state.dialogue = ["Handler Voss", "Rooftop access lock bypassed. Move for extraction."];
    closeModal();
    renderUI();
  }

  function useInteract() {
    if (!state.interact) return;
    if (state.interact === "terminal") {
      ui.insertAdjacentHTML("beforeend", miniMarkup("Camera Hack", "Click execute to loop the museum cameras.", "hack"));
    }
    if (state.interact === "lock") {
      ui.insertAdjacentHTML("beforeend", miniMarkup("Lockpick Bypass", "Click execute to open rooftop access.", "lock"));
    }
    if (state.interact === "diamond") {
      state.objectives.diamond = true;
      state.dialogue = ["Handler Voss", "Diamond secured. Alarms are breathing down your neck. Rooftop route now."];
      renderUI();
    }
  }

  function miniMarkup(title, text, action) {
    return `<div class="offline-modal"><div class="offline-panel offline-mini"><h2>${title}</h2><div class="mini-grid">${Array.from({ length: 25 })
      .map((_, i) => `<button class="node-cell ${[2, 7, 12, 17, 22].includes(i) ? "locked" : ""}"></button>`)
      .join("")}</div><p>${text}</p><button class="offline-button" data-action="${action}">Execute</button></div></div>`;
  }

  function renderUI() {
    if (state.mode !== "game") return;
    ui.innerHTML = `
      <div class="offline-hud">
        <div class="offline-panel">
          <h2>Museum Break-In</h2>
          <div class="offline-list">
            ${objectives
              .map(([id, label]) => `<div class="${state.objectives[id] ? "offline-done" : ""}">${state.objectives[id] ? "[OK]" : "[ ]"} ${label}</div>`)
              .join("")}
          </div>
        </div>
        <div class="offline-panel">
          <h3>Detection ${Math.round(state.stealth)}%</h3>
          <div class="offline-meter"><span style="width:${state.stealth}%;background:${state.stealth > 70 ? "#ff4d6d" : state.stealth > 35 ? "#ffd166" : "#38f8ff"}"></span></div>
          <p>Cash $${state.cash} &nbsp; Files ${state.files} &nbsp; Cards ${state.keycards} &nbsp; Kit ${state.gadgets}</p>
        </div>
      </div>
      <div class="offline-panel offline-dialogue"><h3>${state.dialogue[0]}</h3><div>${state.dialogue[1]}</div></div>
      <div class="offline-panel offline-controls">WASD Move | Mouse Drag Look | E Interact | Shift Sprint</div>
    `;
  }

  function complete(id) {
    if (!state.objectives[id]) {
      state.objectives[id] = true;
      renderUI();
    }
    if (objectives.every(([oid]) => state.objectives[oid]) && !state.complete) {
      state.complete = true;
      const rating = state.stealth < 20 ? "S" : state.stealth < 55 ? "A" : "B";
      localStorage.setItem(SAVE_KEY, JSON.stringify({ completed: true, bestRating: rating }));
      ui.insertAdjacentHTML("beforeend", `<div class="offline-modal"><div class="offline-panel offline-mini"><h2>Mission Complete</h2><p>Rating ${rating}. The Azure Diamond is gone and the rooftop extraction is clean.</p><button class="offline-button" onclick="location.reload()">Main Menu</button></div></div>`);
    }
  }

  function resize() {
    canvas.width = Math.floor(window.innerWidth * devicePixelRatio);
    canvas.height = Math.floor(window.innerHeight * devicePixelRatio);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function update(dt) {
    state.time += dt;
    if (state.mode !== "game") return;
    const forward = { x: Math.sin(state.yaw), z: Math.cos(state.yaw) };
    const right = { x: forward.z, z: -forward.x };
    let mx = 0;
    let mz = 0;
    if (keys.has("w") || keys.has("arrowup")) {
      mx += forward.x;
      mz += forward.z;
    }
    if (keys.has("s") || keys.has("arrowdown")) {
      mx -= forward.x;
      mz -= forward.z;
    }
    if (keys.has("a") || keys.has("arrowleft")) {
      mx -= right.x;
      mz -= right.z;
    }
    if (keys.has("d") || keys.has("arrowright")) {
      mx += right.x;
      mz += right.z;
    }
    const len = Math.hypot(mx, mz) || 1;
    if (mx || mz) {
      const speed = (keys.has("shift") ? 16 : 10) * dt;
      state.player.x = clamp(state.player.x + (mx / len) * speed, -34, 44);
      state.player.z = clamp(state.player.z + (mz / len) * speed, -45, 38);
    }

    state.guards.forEach((g) => {
      const target = g.path[g.index];
      const dx = target[0] - g.x;
      const dz = target[1] - g.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.8) g.index = (g.index + 1) % g.path.length;
      else {
        g.x += (dx / d) * g.speed * dt;
        g.z += (dz / d) * g.speed * dt;
        g.rot = Math.atan2(dx, dz);
      }
    });

    let spotted = false;
    state.guards.forEach((g) => {
      const dx = state.player.x - g.x;
      const dz = state.player.z - g.z;
      const d = Math.hypot(dx, dz);
      const dot = Math.sin(g.rot) * (dx / (d || 1)) + Math.cos(g.rot) * (dz / (d || 1));
      if (d < 13 && dot > 0.35) spotted = true;
    });
    state.cameras.forEach((c) => {
      const dx = state.player.x - c.x;
      const dz = state.player.z - c.z;
      const d = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const delta = Math.abs(Math.atan2(Math.sin(angle - c.rot), Math.cos(angle - c.rot)));
      if (d < 17 && delta < 0.55 && !state.objectives.disable) spotted = true;
    });
    state.lasers.forEach((l) => {
      if (Math.abs(state.player.z - l.z) < 0.8 && state.player.x > l.min && state.player.x < l.max) spotted = true;
    });
    state.stealth = clamp(state.stealth + (spotted ? 28 : -9) * dt, 0, 100);
    if (state.stealth > 65) state.dialogue = ["Nyx", "You are hot on their grid. Break line of sight before it locks."];

    if (state.player.z < 14) complete("entry");
    state.interact = null;
    if (distance(state.player, { x: -23, z: -9 }) < 4) state.interact = "terminal";
    if (distance(state.player, { x: 31, z: -37 }) < 4) state.interact = "lock";
    if (!state.objectives.diamond && distance(state.player, { x: 12, z: -18 }) < 5) state.interact = "diamond";
    if (state.interact) state.dialogue = ["Action", `Press E to ${state.interact === "terminal" ? "hack cameras" : state.interact === "lock" ? "pick rooftop lock" : "steal the diamond"}.`];

    state.pickups.forEach((p) => {
      if (!p.live || distance(state.player, p) > 2.2) return;
      p.live = false;
      if (p.kind === "cash") state.cash += 500;
      if (p.kind === "file") state.files += 1;
      if (p.kind === "keycard") {
        state.keycards += 1;
        complete("keycard");
      }
      if (p.kind === "gadget") state.gadgets += 1;
      state.dialogue = ["Handler Voss", `${p.label} acquired.`];
    });
    if (state.player.z < -35 && state.player.x > 25 && state.objectives.diamond) complete("escape");
    renderUI();
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  function project(x, z, y = 0) {
    const camX = state.player.x - Math.sin(state.yaw) * 24;
    const camZ = state.player.z - Math.cos(state.yaw) * 24;
    const dx = x - camX;
    const dz = z - camZ;
    const sin = Math.sin(-state.yaw);
    const cos = Math.cos(-state.yaw);
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos + 42;
    const scale = 620 / Math.max(4, rz);
    return { x: innerWidth / 2 + rx * scale, y: innerHeight * 0.66 - y * scale, s: scale, rz };
  }

  function drawBox(x, z, w, d, height, color, glow) {
    const p = project(x, z, height);
    if (p.rz < 2) return;
    const bw = w * p.s;
    const bh = height * p.s;
    ctx.fillStyle = color;
    ctx.shadowColor = glow || "transparent";
    ctx.shadowBlur = glow ? 18 : 0;
    ctx.fillRect(p.x - bw / 2, p.y, bw, bh);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,.08)";
    ctx.fillRect(p.x - bw / 2, p.y, bw, Math.max(2, bh * 0.06));
  }

  function draw() {
    const w = innerWidth;
    const hgt = innerHeight;
    const grad = ctx.createLinearGradient(0, 0, 0, hgt);
    grad.addColorStop(0, "#050713");
    grad.addColorStop(0.55, "#07111f");
    grad.addColorStop(1, "#02050c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, hgt);
    ctx.fillStyle = "rgba(56,248,255,.08)";
    for (let i = 0; i < 70; i++) {
      const x = ((i * 137) % w) - 20;
      const y = ((i * 61 + state.time * 30) % hgt);
      ctx.fillRect(x, y, 1, 18);
    }
    for (let i = 0; i < 46; i++) {
      const x = ((i * 19) % 120) - 60;
      const z = i % 2 ? 54 + ((i * 11) % 42) : -54 - ((i * 7) % 38);
      drawBox(x, z, 4 + (i % 5), 4, 8 + (i % 8) * 3, "#091121", ["#38f8ff", "#ff3df2", "#ffd166"][i % 3]);
    }
    ctx.strokeStyle = "rgba(56,248,255,.22)";
    ctx.lineWidth = 2;
    for (let z = -44; z <= 38; z += 10) {
      const a = project(-34, z);
      const b = project(44, z);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    drawBox(5, 38, 74, 1, 7, "#111827");
    drawBox(5, -46, 74, 1, 7, "#111827");
    drawBox(-32, -4, 1, 84, 7, "#111827");
    drawBox(42, -4, 1, 84, 7, "#111827");
    drawBox(12, -18, 8, 8, 5, "rgba(120,236,255,.28)", "#38f8ff");
    if (!state.objectives.diamond) drawBox(12, -18, 1.5, 1.5, 2, "#a9fbff", "#38f8ff");
    drawBox(-23, -9, 2.3, 1.2, 2, "#0b1422", "#38f8ff");
    drawBox(31, -37, 2, 1, 3, "#22152e", "#ff3df2");
    state.lasers.forEach((l) => {
      const a = project(l.min, l.z, 1.5);
      const b = project(l.max, l.z, 1.5);
      ctx.strokeStyle = "#ff3df2";
      ctx.shadowColor = "#ff3df2";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
    });
    state.cameras.forEach((c) => {
      drawBox(c.x, c.z, 1.5, 1, 2, "#101722", "#38f8ff");
      const p = project(c.x + Math.sin(c.rot) * 8, c.z + Math.cos(c.rot) * 8, 0.4);
      const q = project(c.x, c.z, 0.4);
      ctx.strokeStyle = "rgba(56,248,255,.32)";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.lineWidth = 2;
    });
    state.pickups.forEach((p) => {
      if (p.live) drawBox(p.x, p.z, 1.2, 1.2, 1.2, p.kind === "cash" ? "#ffd166" : p.kind === "file" ? "#61ffb3" : p.kind === "keycard" ? "#38f8ff" : "#ff3df2", "#ffffff");
    });
    state.guards.forEach((g) => {
      drawBox(g.x, g.z, 1.2, 1.2, 2.5, "#2a1020", "#ff4d6d");
      const a = project(g.x, g.z, 0.4);
      const b = project(g.x + Math.sin(g.rot) * 9, g.z + Math.cos(g.rot) * 9, 0.4);
      ctx.strokeStyle = "rgba(255,77,109,.24)";
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.lineWidth = 2;
    });
    drawBox(state.player.x, state.player.z, 1.2, 1.2, 2.8, "#0f172a", "#38f8ff");
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }
  renderUI();
  requestAnimationFrame(loop);
}

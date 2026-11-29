
/* COMMANDER: 2021 — abstract, fictionalized strategy simulation.
   Geographic map is context only. All settlement nodes and status changes
   are fictional game abstractions. Territorial initiatives are political,
   diplomatic and civic processes, not military operations.
*/

const $ = id => document.getElementById(id);
const START = new Date(Date.UTC(2021, 0, 1));
const STORAGE_KEY = "commander2021_save_v1";

const state = {
  date: new Date(START),
  day: 1,
  paused: true,
  speed: 2,
  selected: null,

  budget: 100,
  support: 61,
  stability: 74,
  relations: 42,

  personnel: 420,
  reserve: 85,
  equipment: 76,
  supply: 81,

  ai: 36,
  aiMood: "ИИ анализирует стартовые условия и экономические показатели.",

  economyFocus: "balanced",
  diplomacy: 0,
  events: [],
  achievements: [],

  nodes: [
    {
      id: "crimea",
      name: "Крымский узел",
      type: "Стартовый статус",
      side: "ru",
      lat: 45.1,
      lng: 34.1,
      pop: 20000,
      stability: 82,
      infra: 76,
      localSupport: 78,
      history: [],
      desc: "Игровая отметка фактического контроля РФ на начало сценария. Международно признанный статус полуострова отличается от фактического контроля."
    },
    {
      id: "east-a",
      name: "Восточный узел A",
      type: "Игровой населённый пункт",
      side: "ua",
      lat: 48.2,
      lng: 37.4,
      pop: 30000,
      stability: 67,
      infra: 62,
      localSupport: 34,
      history: [],
      desc: "Вымышленный населённый пункт восточного игрового театра."
    },
    {
      id: "east-b",
      name: "Восточный узел B",
      type: "Игровой населённый пункт",
      side: "local",
      lat: 48.0,
      lng: 39.1,
      pop: 20000,
      stability: 61,
      infra: 55,
      localSupport: 52,
      history: [],
      desc: "Абстрактный игровой узел, не соответствующий конкретному реальному населённому пункту."
    },
    {
      id: "south-a",
      name: "Южный узел A",
      type: "Игровой населённый пункт",
      side: "ua",
      lat: 46.5,
      lng: 32.7,
      pop: 20000,
      stability: 70,
      infra: 66,
      localSupport: 29,
      history: [],
      desc: "Вымышленный населённый пункт южного игрового театра."
    },
    {
      id: "north-a",
      name: "Северный узел A",
      type: "Игровой населённый пункт",
      side: "ua",
      lat: 51.1,
      lng: 31.2,
      pop: 30000,
      stability: 72,
      infra: 71,
      localSupport: 24,
      history: [],
      desc: "Вымышленный населённый пункт северного игрового театра."
    },
    {
      id: "center-a",
      name: "Центральный узел A",
      type: "Игровой населённый пункт",
      side: "ua",
      lat: 49.4,
      lng: 31.0,
      pop: 30000,
      stability: 74,
      infra: 73,
      localSupport: 22,
      history: [],
      desc: "Вымышленный населённый пункт центрального игрового театра."
    },
    {
      id: "west-a",
      name: "Западный узел A",
      type: "Игровой населённый пункт",
      side: "ua",
      lat: 49.8,
      lng: 24.0,
      pop: 20000,
      stability: 78,
      infra: 77,
      localSupport: 18,
      history: [],
      desc: "Вымышленный населённый пункт западного игрового театра."
    },
    {
      id: "capital",
      name: "Столичный узел",
      type: "Крупный городской узел",
      side: "ua",
      lat: 50.45,
      lng: 30.52,
      pop: 50000,
      stability: 86,
      infra: 91,
      localSupport: 12,
      history: [],
      desc: "Абстрактный городской игровой узел. Его контроль и устойчивость рассчитываются условно."
    },
    {
      id: "don-east",
      name: "Восточный район Донбасса",
      type: "Стартовая игровая зона",
      side: "local",
      lat: 48.0,
      lng: 37.8,
      pop: 30000,
      stability: 64,
      infra: 58,
      localSupport: 65,
      history: [],
      desc: "Условное отображение части территории вне контроля правительства Украины на начало 2021 года; не является картой точных границ."
    },
    {
      id: "don-north",
      name: "Северный район Донбасса",
      type: "Стартовая игровая зона",
      side: "local",
      lat: 48.4,
      lng: 38.0,
      pop: 20000,
      stability: 59,
      infra: 53,
      localSupport: 58,
      history: [],
      desc: "Условная игровая зона со спорным фактическим контролем на начало сценария."
    }
  ]
};

const sideNames = {
  ru: "Российская сторона",
  ua: "Украинская сторона",
  local: "Местное управление / спорный статус",
  neutral: "Нейтральный статус"
};

const sideColors = {
  ru: "#d66d70",
  ua: "#5e9be0",
  local: "#e8ad4c",
  neutral: "#9da9b7"
};

let map;
let markers = {};
let timer = null;
let darkTiles = null;
let lightTiles = null;


// =============================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// =============================

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function getNode(id) {
  return state.nodes.find(node => node.id === id);
}

function getDateLabel() {
  return state.date.toLocaleDateString("ru-RU", {
    timeZone: "UTC"
  });
}

function recordNodeHistory(node, title, description) {
  if (!Array.isArray(node.history)) {
    node.history = [];
  }

  node.history.unshift({
    date: getDateLabel(),
    title,
    description
  });

  if (node.history.length > 20) {
    node.history.pop();
  }
}

function ensureNodeData() {
  state.nodes.forEach(node => {
    if (typeof node.localSupport !== "number") {
      node.localSupport = 35;
    }

    if (!Array.isArray(node.history)) {
      node.history = [];
    }

    if (typeof node.lastDevelopmentDay !== "number") {
      node.lastDevelopmentDay = -1;
    }
  });

  if (!Array.isArray(state.events)) {
    state.events = [];
  }

  if (!Array.isArray(state.achievements)) {
    state.achievements = [];
  }

  if (typeof state.diplomacy !== "number") {
    state.diplomacy = 0;
  }
}


// =============================
// КАРТА
// =============================

function initMap() {
  map = L.map("map", {
    zoomControl: true,
    scrollWheelZoom: true
  }).setView([49.4, 31.2], 5);

  lightTiles = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }
  ).addTo(map);

  darkTiles = L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    {
      maxZoom: 18,
      attribution: "&copy; OpenStreetMap &copy; CARTO"
    }
  );

  renderMarkers();
}

function renderMarkers() {
  if (!map) return;

  Object.values(markers).forEach(marker => {
    map.removeLayer(marker);
  });

  markers = {};

  state.nodes.forEach(node => {
    const icon = L.divIcon({
      className: "",
      html: `
        <div class="game-marker"
          style="
            width:15px;
            height:15px;
            background:${sideColors[node.side]};
          ">
        </div>
      `,
      iconSize: [15, 15],
      iconAnchor: [7, 7]
    });

    const marker = L.marker(
      [node.lat, node.lng],
      { icon }
    ).addTo(map);

    marker.bindTooltip(node.name, {
      direction: "top",
      offset: [0, -6]
    });

    marker.on("click", () => {
      selectNode(node.id);
    });

    markers[node.id] = marker;
  });
}


// =============================
// КАРТОЧКА ИГРОВОГО УЗЛА
// =============================

function selectNode(id) {
  const node = getNode(id);
  if (!node) return;

  state.selected = id;

  $("locationPanel").innerHTML = `
    <div class="location-card">

      <span class="location-badge">
        ${node.type}
      </span>

      <h3>${node.name}</h3>

      <p>${node.desc}</p>

      <div class="location-stats">

        <div class="loc-stat">
          <span>Текущий статус</span>
          <b>${sideNames[node.side]}</b>
        </div>

        <div class="loc-stat">
          <span>Стабильность</span>
          <b>${node.stability}%</b>
        </div>

        <div class="loc-stat">
          <span>Население</span>
          <b>${node.pop.toLocaleString("ru-RU")}</b>
        </div>

        <div class="loc-stat">
          <span>Инфраструктура</span>
          <b>${node.infra}%</b>
        </div>

        <div class="loc-stat">
          <span>Местная поддержка</span>
          <b>${node.localSupport}%</b>
        </div>

      </div>

      <div class="location-actions">

        <button onclick="openNodeDetails('${node.id}')">
          Открыть подробную карточку →
        </button>

        <button onclick="openDevelopment('${node.id}')">
          Развитие региона →
        </button>

        <button onclick="startTerritorialInitiative('${node.id}')">
          Территориальная инициатива
        </button>

      </div>
    </div>
  `;

  document.querySelectorAll(".intel-tab").forEach(tab => {
    tab.classList.toggle(
      "active",
      tab.dataset.tab === "location"
    );
  });

  $("locationPanel").classList.remove("hidden");
  $("newsPanel").classList.add("hidden");
}

window.openNodeDetails = id => {
  const node = getNode(id);
  if (!node) return;

  const history = node.history.length
    ? node.history.map(item => `
        <div class="news-item">
          <small>${item.date} · ${item.title}</small>
          <p>${item.description}</p>
        </div>
      `).join("")
    : '<p class="muted">История изменений пока пуста.</p>';

  openModal(
    node.name,
    `
      <div class="modal-content">

        <p>${node.desc}</p>

        <div class="modal-grid">

          <div class="modal-stat">
            <small>Статус</small>
            <b>${sideNames[node.side]}</b>
          </div>

          <div class="modal-stat">
            <small>Стабильность</small>
            <b>${node.stability}%</b>
          </div>

          <div class="modal-stat">
            <small>Инфраструктура</small>
            <b>${node.infra}%</b>
          </div>

          <div class="modal-stat">
            <small>Население</small>
            <b>${node.pop.toLocaleString("ru-RU")}</b>
          </div>

          <div class="modal-stat">
            <small>Местная поддержка</small>
            <b>${node.localSupport}%</b>
          </div>

        </div>

        <h3>История статуса и развития</h3>
        ${history}

        <button
          class="modal-action secondary"
          onclick="closeModal()">
          Закрыть
        </button>

      </div>
    `
  );
};


// =============================
// ТЕРРИТОРИАЛЬНЫЕ ИНИЦИАТИВЫ
// =============================

window.startTerritorialInitiative = id => {
  const node = getNode(id);

  if (!node) {
    showToast("Игровой узел не найден");
    return;
  }

  if (node.side === "ru") {
    showToast("Этот узел уже имеет российский игровой статус");
    return;
  }

  if (state.budget < 8) {
    showToast("Недостаточно средств. Требуется 8 млрд ₽");
    return;
  }

  openModal(
    "Территориальная инициатива",
    `
      <div class="modal-content">

        <p>
          Инициатива представляет собой условный
          дипломатический и общественно-политический процесс.
          Результат зависит от местной поддержки,
          стабильности и международных отношений.
        </p>

        <div class="modal-grid">

          <div class="modal-stat">
            <small>Игровой узел</small>
            <b>${node.name}</b>
          </div>

          <div class="modal-stat">
            <small>Текущий статус</small>
            <b>${sideNames[node.side]}</b>
          </div>

          <div class="modal-stat">
            <small>Местная поддержка</small>
            <b>${node.localSupport}%</b>
          </div>

          <div class="modal-stat">
            <small>Стабильность</small>
            <b>${node.stability}%</b>
          </div>

          <div class="modal-stat">
            <small>Международные отношения</small>
            <b>${state.relations}%</b>
          </div>

          <div class="modal-stat">
            <small>Стоимость инициативы</small>
            <b>8 млрд ₽</b>
          </div>

        </div>

        <p class="muted">
          При успешном результате возможно согласованное
          изменение игрового административного статуса.
          Неудача может привести к снижению поддержки
          и ухудшению международных отношений.
        </p>

        <button
          class="modal-action"
          onclick="resolveTerritorialInitiative('${node.id}')">
          Подтвердить инициативу
        </button>

        <button
          class="modal-action secondary"
          onclick="closeModal()">
          Отмена
        </button>

      </div>
    `
  );
};

window.resolveTerritorialInitiative = id => {
  const node = getNode(id);

  if (!node) return;

  if (node.side === "ru") {
    closeModal();
    showToast("Узел уже имеет этот статус");
    return;
  }

  if (state.budget < 8) {
    closeModal();
    showToast("Недостаточно средств");
    return;
  }

  state.budget -= 8;
  state.diplomacy++;

  const score =
    node.localSupport * 0.45 +
    node.stability * 0.20 +
    state.relations * 0.20 +
    state.support * 0.15;

  const roll = Math.random() * 100;

  if (score >= 58 && roll <= score) {
    node.side = "ru";

    node.stability = clamp(node.stability - 4);
    node.localSupport = clamp(node.localSupport + 3);

    state.relations = clamp(state.relations - 7);
    state.support = clamp(state.support - 1);

    recordNodeHistory(
      node,
      "Согласованное изменение статуса",
      "В альтернативном сценарии достигнуто условное соглашение об изменении административного статуса."
    );

    addEvent(
      "Изменение игрового статуса",
      `${node.name}: достигнуто условное соглашение об изменении административного статуса.`
    );

    showToast("Инициатива завершилась успешно");

  } else if (score >= 38 && roll <= score + 22) {
    node.side = "neutral";

    node.stability = clamp(node.stability - 2);
    node.localSupport = clamp(node.localSupport - 2);

    state.relations = clamp(state.relations - 3);

    recordNodeHistory(
      node,
      "Переход к нейтральному статусу",
      "Стороны согласились временно оставить вопрос управления открытым."
    );

    addEvent(
      "Нейтральный статус",
      `${node.name}: стороны не достигли окончательного соглашения. Установлен временный нейтральный статус.`
    );

    showToast("Узел получил нейтральный статус");

  } else {
    node.stability = clamp(node.stability - 3);
    node.localSupport = clamp(node.localSupport - 4);

    state.relations = clamp(state.relations - 5);
    state.support = clamp(state.support - 2);

    recordNodeHistory(
      node,
      "Инициатива не принята",
      "Переговорный процесс не получил достаточной поддержки. Статус узла не изменился."
    );

    addEvent(
      "Дипломатическая неудача",
      `${node.name}: инициатива не получила достаточной поддержки. Статус остался прежним.`
    );

    showToast("Инициатива не получила поддержки");
  }

  closeModal();

  renderMarkers();
  render();
  autoSave();

  if (state.selected) {
    selectNode(state.selected);
  }
};


// =============================
// РАЗВИТИЕ ИГРОВЫХ РЕГИОНОВ
// =============================

const developmentActions = {
  investment: {
    name: "Инвестиционная программа",
    cost: 6,
    support: 2,
    stability: 3,
    infra: 3,
    relations: 0,
    description: "Финансирование местных гражданских проектов."
  },

  infrastructure: {
    name: "Развитие инфраструктуры",
    cost: 8,
    support: 1,
    stability: 3,
    infra: 8,
    relations: 0,
    description: "Модернизация коммунальных систем и общественных объектов."
  },

  social: {
    name: "Социальная программа",
    cost: 5,
    support: 7,
    stability: 2,
    infra: 0,
    relations: 0,
    description: "Поддержка образования, здравоохранения и социальных учреждений."
  },

  dialogue: {
    name: "Гражданский диалог",
    cost: 4,
    support: 4,
    stability: 2,
    infra: 0,
    relations: 2,
    description: "Открытые общественные консультации и обсуждение местных потребностей."
  }
};

window.openDevelopment = id => {
  const node = getNode(id);
  if (!node) return;

  const available =
    node.lastDevelopmentDay !== state.day;

  const actions = Object.entries(developmentActions)
    .map(([key, action]) => `
      <div class="news-item">

        <h3>${action.name}</h3>

        <p>${action.description}</p>

        <p class="muted">
          Стоимость: ${action.cost} млрд ₽
        </p>

        <p>
          Поддержка: +${action.support} ·
          Стабильность: +${action.stability} ·
          Инфраструктура: +${action.infra}
          ${action.relations ? ` · Отношения: +${action.relations}` : ""}
        </p>

        <button
          class="modal-action"
          ${!available ? "disabled" : ""}
          onclick="developNode('${id}', '${key}')">
          Запустить программу
        </button>

      </div>
    `).join("");

  openModal(
    `Развитие: ${node.name}`,
    `
      <div class="modal-content">

        <p>
          Выбирай гражданские программы для улучшения
          качества жизни и устойчивости игрового региона.
        </p>

        <div class="modal-grid">

          <div class="modal-stat">
            <small>Местная поддержка</small>
            <b>${node.localSupport}%</b>
          </div>

          <div class="modal-stat">
            <small>Стабильность</small>
            <b>${node.stability}%</b>
          </div>

          <div class="modal-stat">
            <small>Инфраструктура</small>
            <b>${node.infra}%</b>
          </div>

          <div class="modal-stat">
            <small>Бюджет</small>
            <b>${state.budget} млрд ₽</b>
          </div>

        </div>

        ${
          available
            ? actions
            : '<p class="muted">Сегодня ты уже проводил программу развития этого узла. Следующее действие будет доступно завтра.</p>'
        }

        <button
          class="modal-action secondary"
          onclick="closeModal()">
          Закрыть
        </button>

      </div>
    `
  );
};

window.developNode = (id, kind) => {
  const node = getNode(id);
  const action = developmentActions[kind];

  if (!node || !action) return;

  if (node.lastDevelopmentDay === state.day) {
    showToast("Сегодня этот узел уже развивался");
    return;
  }

  if (state.budget < action.cost) {
    showToast("Недостаточно средств");
    return;
  }

  state.budget -= action.cost;

  node.localSupport = clamp(
    node.localSupport + action.support
  );

  node.stability = clamp(
    node.stability + action.stability
  );

  node.infra = clamp(
    node.infra + action.infra
  );

  state.relations = clamp(
    state.relations + action.relations
  );

  node.lastDevelopmentDay = state.day;

  recordNodeHistory(
    node,
    action.name,
    `${action.description} Местная поддержка: ${node.localSupport}%, стабильность: ${node.stability}%, инфраструктура: ${node.infra}%.`
  );

  addEvent(
    "Развитие региона",
    `${node.name}: запущена программа «${action.name}».`
  );

  closeModal();
  render();
  autoSave();

  if (state.selected) {
    selectNode(state.selected);
  }

  showToast("Программа успешно запущена");
};


// =============================
// ОБНОВЛЕНИЕ ИНТЕРФЕЙСА
// =============================

function render() {
  $("dateLabel").textContent =
    getDateLabel();

  $("dayTag").textContent =
    `ДЕНЬ ${state.day}`;

  $("budgetValue").textContent =
    `${state.budget} млрд ₽`;

  $("supportValue").textContent =
    state.support + "%";

  $("stabilityValue").textContent =
    state.stability + "%";

  $("relationsValue").textContent =
    state.relations + "%";

  $("budgetBar").style.width =
    clamp(state.budget, 0, 100) + "%";

  $("supportBar").style.width =
    state.support + "%";

  $("stabilityBar").style.width =
    state.stability + "%";

  $("relationsBar").style.width =
    state.relations + "%";

  $("personnel").textContent =
    state.personnel;

  $("reserve").textContent =
    state.reserve;

  $("equipment").textContent =
    state.equipment;

  $("supply").textContent =
    state.supply + "%";

  $("aiBar").style.width =
    state.ai + "%";

  $("aiStatus").textContent =
    state.aiMood;

  renderControlSummary();
  renderNews();

  if (state.selected) {
    selectNode(state.selected);
  }
}

function renderControlSummary() {
  const counts = {
    ru: 0,
    ua: 0,
    local: 0,
    neutral: 0
  };

  state.nodes.forEach(node => {
    counts[node.side]++;
  });

  const total = state.nodes.length;

  $("controlSummary").innerHTML = [
    ["Российская сторона", "ru"],
    ["Украинская сторона", "ua"],
    ["Местное управление", "local"],
    ["Нейтральный статус", "neutral"]
  ].map(([label, key]) => `
    <div class="control-row">

      <span>${label}</span>

      <div class="control-track">
        <i style="
          width:${counts[key] / total * 100}%;
          background:${sideColors[key]};
        "></i>
      </div>

      <b>${counts[key]}</b>

    </div>
  `).join("");
}


// =============================
// СОБЫТИЯ
// =============================

function addEvent(title, text) {
  state.events.unshift({
    date: getDateLabel(),
    title,
    text
  });

  if (state.events.length > 50) {
    state.events.pop();
  }

  $("briefing").textContent = text;
}

function renderNews() {
  $("newsFeed").innerHTML =
    state.events.slice(0, 8).map(event => `
      <div class="news-item">

        <small>
          ${event.date} · ${event.title}
        </small>

        <p>${event.text}</p>

      </div>
    `).join("") ||
    '<p class="muted">Событий пока нет.</p>';
}

function randomEvent() {
  const events = [
    [
      "Экономическая сводка",
      "Опубликованы новые макроэкономические данные. Бюджетная модель обновлена."
    ],
    [
      "Дипломатические сигналы",
      "Несколько европейских государств призвали к снижению напряжённости и открытию переговорных каналов."
    ],
    [
      "Общественное мнение",
      "Внутренняя дискуссия усилилась. Показатель общественной поддержки немного изменился."
    ],
    [
      "Гуманитарная повестка",
      "Международные организации предложили расширить гуманитарные программы."
    ],
    [
      "Энергетический рынок",
      "Изменение цен на энергоресурсы повлияло на доходы и расходы бюджета."
    ]
  ];

  const event =
    events[Math.floor(Math.random() * events.length)];

  if (event[0] === "Общественное мнение") {
    state.support = clamp(
      state.support + (Math.random() > 0.5 ? 1 : -2),
      20,
      90
    );
  }

  if (event[0] === "Энергетический рынок") {
    state.budget = clamp(
      state.budget + (Math.random() > 0.5 ? 3 : -3),
      0,
      250
    );
  }

  addEvent(event[0], event[1]);
}


// =============================
// ИИ
// =============================

function aiDecision() {
  const choices = [
    "Украинское командование усилило дипломатическую активность и запросило дополнительные международные консультации.",
    "ИИ пересмотрел экономические приоритеты и направил ресурсы на устойчивость инфраструктуры.",
    "Украинское командование повысило готовность гражданских служб и усилило информационную работу.",
    "ИИ выбрал осторожную стратегию сохранения ресурсов и поддержания внутренней стабильности."
  ];

  state.aiMood =
    choices[Math.floor(Math.random() * choices.length)];

  addEvent(
    "Решение ИИ",
    state.aiMood
  );

  state.nodes.forEach(node => {
    if (node.side === "ua" || node.side === "neutral") {
      node.stability = clamp(
        node.stability + (Math.random() > 0.5 ? 1 : -1)
      );
    }
  });
}


// =============================
// ИГРОВОЕ ВРЕМЯ
// =============================

function advanceDay() {
  state.date.setUTCDate(
    state.date.getUTCDate() + 1
  );

  state.day++;

  const income =
    state.economyFocus === "growth" ? 2 : 1;

  state.budget = clamp(
    state.budget +
    income -
    (state.economyFocus === "defense" ? 2 : 1),
    0,
    250
  );

  state.supply = clamp(
    state.supply + (Math.random() > 0.45 ? 1 : -1),
    25,
    100
  );

  state.stability = clamp(
    state.stability + (Math.random() > 0.55 ? 1 : -1),
    20,
    100
  );

  state.ai = clamp(
    state.ai + (Math.random() > 0.5 ? 2 : -1),
    10,
    95
  );

  if (Math.random() < 0.23) {
    randomEvent();
  }

  if (Math.random() < 0.16) {
    aiDecision();
  }

  if (Math.random() < 0.10) {
    state.nodes.forEach(node => {
      if (node.side !== "ru") {
        node.localSupport = clamp(
          node.localSupport + (Math.random() > 0.5 ? 1 : -1)
        );
      }
    });
  }

  if (
    state.day >= 7 &&
    !state.achievements.includes("week")
  ) {
    state.achievements.push("week");

    addEvent(
      "Достижение",
      "Первая неделя кампании завершена."
    );
  }

  renderMarkers();
  render();
  autoSave();
}

function tick() {
  if (state.paused) return;
  advanceDay();
}

function setPaused(value) {
  state.paused = value;

  $("pauseBtn").textContent =
    value ? "▶ Продолжить" : "Ⅱ Пауза";

  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  if (!value) {
    timer = setInterval(
      tick,
      Math.max(500, 2200 / state.speed)
    );
  }
}

function tickForced() {
  advanceDay();
}


// =============================
// МОДАЛЬНЫЕ ОКНА
// =============================

function openModal(title, html) {
  $("modalTitle").textContent = title;
  $("modalBody").innerHTML = html;
  $("modalBackdrop").classList.remove("hidden");
}

function closeModal() {
  $("modalBackdrop").classList.add("hidden");
}

window.closeModal = closeModal;

function panelContent(which) {
  const templates = {

    overview: [
      "Обзор кампании",
      `
        <div class="modal-content">

          <p>
            Кампания началась 1 января 2021 года.
            Это альтернативно-историческая стратегическая
            игра с условной моделью государственных
            показателей и вымышленными игровыми узлами.
          </p>

          <div class="modal-grid">

            <div class="modal-stat">
              <small>День кампании</small>
              <b>${state.day}</b>
            </div>

            <div class="modal-stat">
              <small>Бюджет</small>
              <b>${state.budget} млрд ₽</b>
            </div>

            <div class="modal-stat">
              <small>Поддержка</small>
              <b>${state.support}%</b>
            </div>

            <div class="modal-stat">
              <small>Стабильность</small>
              <b>${state.stability}%</b>
            </div>

          </div>
        </div>
      `
    ],

    army: [
      "Силы и ресурсы",
      `
        <div class="modal-content">

          <p>
            Условные показатели ресурсов — не реальные
            сведения о вооружённых силах и не модель
            боевого применения.
          </p>

          <div class="modal-grid">

            <div class="modal-stat">
              <small>Личный состав</small>
              <b>${state.personnel}</b>
            </div>

            <div class="modal-stat">
              <small>Резерв</small>
              <b>${state.reserve}</b>
            </div>

            <div class="modal-stat">
              <small>Готовность техники</small>
              <b>${state.equipment}%</b>
            </div>

            <div class="modal-stat">
              <small>Снабжение</small>
              <b>${state.supply}%</b>
            </div>

          </div>

          <button
            class="modal-action"
            onclick="changeReserve()">
            Подготовить условный резерв (−5 млрд ₽)
          </button>

        </div>
      `
    ],

    diplomacy: [
      "Дипломатия",
      `
        <div class="modal-content">

          <p>
            Выбирай дипломатические инициативы.
            Решения меняют отношения, поддержку
            и бюджетные показатели.
          </p>

          <div class="modal-grid">

            <div class="modal-stat">
              <small>Международные отношения</small>
              <b>${state.relations}%</b>
            </div>

            <div class="modal-stat">
              <small>Дипломатические инициативы</small>
              <b>${state.diplomacy}</b>
            </div>

          </div>

          <button
            class="modal-action"
            onclick="diplomaticMove('talks')">
            Предложить международные переговоры
          </button>

          <button
            class="modal-action secondary"
            onclick="diplomaticMove('humanitarian')">
            Гуманитарная инициатива
          </button>

        </div>
      `
    ],

    economy: [
      "Экономика",
      `
        <div class="modal-content">

          <p>
            Выбери экономический приоритет
            на ближайший период.
          </p>

          <div class="modal-grid">

            <div class="modal-stat">
              <small>Бюджет</small>
              <b>${state.budget} млрд ₽</b>
            </div>

            <div class="modal-stat">
              <small>Текущий приоритет</small>
              <b>${state.economyFocus}</b>
            </div>

          </div>

          <button
            class="modal-action"
            onclick="setEconomy('growth')">
            Экономический рост
          </button>

          <button
            class="modal-action secondary"
            onclick="setEconomy('balanced')">
            Сбалансированный бюджет
          </button>

          <button
            class="modal-action secondary"
            onclick="setEconomy('defense')">
            Повышенные расходы на устойчивость
          </button>

        </div>
      `
    ],

    media: [
      "СМИ и общество",
      `
        <div class="modal-content">

          <p>
            Информационная среда влияет на общественную
            поддержку и устойчивость. Здесь доступны
            нейтральные публичные коммуникации
            и открытые брифинги.
          </p>

          <div class="modal-grid">

            <div class="modal-stat">
              <small>Поддержка</small>
              <b>${state.support}%</b>
            </div>

            <div class="modal-stat">
              <small>Стабильность</small>
              <b>${state.stability}%</b>
            </div>

          </div>

          <button
            class="modal-action"
            onclick="publicBriefing()">
            Провести открытый брифинг
          </button>

        </div>
      `
    ],

    achievements: [
      "Достижения",
      `
        <div class="modal-content">

          <p>Награды за прохождение кампании.</p>

          <ul>
            ${
              state.achievements.length
                ? state.achievements.map(a =>
                    `<li>${
                      a === "week"
                        ? "Первая неделя"
                        : "Достижение"
                    }</li>`
                  ).join("")
                : "<li>Пока нет достижений. Продолжайте кампанию.</li>"
            }
          </ul>

        </div>
      `
    ]
  };

  const [title, body] =
    templates[which] || templates.overview;

  openModal(title, body);
}


// =============================
// ИГРОВЫЕ ДЕЙСТВИЯ
// =============================

window.changeReserve = () => {
  if (state.budget < 5) {
    return showToast("Недостаточно средств");
  }

  state.budget -= 5;
  state.reserve += 5;

  addEvent(
    "Подготовка резерва",
    "Условный резерв увеличен на 5 единиц."
  );

  render();
  panelContent("army");
};

window.diplomaticMove = kind => {
  state.diplomacy++;

  if (kind === "talks") {
    state.relations =
      clamp(state.relations + 5);

    state.budget =
      Math.max(0, state.budget - 2);

    addEvent(
      "Дипломатия",
      "Открыт международный переговорный канал. Отношения улучшились."
    );

  } else {
    state.relations =
      clamp(state.relations + 3);

    state.support =
      clamp(state.support + 2);

    addEvent(
      "Гуманитарная инициатива",
      "Запущена гуманитарная программа. Международные отношения улучшились."
    );
  }

  render();
  panelContent("diplomacy");
};

window.setEconomy = mode => {
  state.economyFocus = mode;

  addEvent(
    "Экономическая политика",
    "Изменён экономический приоритет государства."
  );

  render();
  panelContent("economy");
};

window.publicBriefing = () => {
  state.support =
    clamp(state.support + 2);

  state.stability =
    clamp(state.stability + 1);

  addEvent(
    "Открытый брифинг",
    "Правительство провело публичный брифинг с обновлением доступной информации."
  );

  render();
  panelContent("media");
};


// =============================
// СОХРАНЕНИЕ
// =============================

function serialize() {
  return {
    ...state,
    date: state.date.toISOString()
  };
}

function autoSave() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(serialize())
    );

    $("saveStatus").textContent =
      "Автосохранено";

  } catch (error) {
    $("saveStatus").textContent =
      "Автосохранение недоступно";
  }
}

function loadState(data) {
  Object.assign(state, data);

  state.date = new Date(data.date);
  state.paused = true;

  ensureNodeData();

  setPaused(true);

  render();
  renderMarkers();

  if (state.selected) {
    selectNode(state.selected);
  }

  showToast("Кампания загружена");
}

function saveFile() {
  const blob = new Blob(
    [JSON.stringify(serialize(), null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "commander-2021-save.json";
  a.click();

  URL.revokeObjectURL(url);

  showToast("Файл сохранения подготовлен");
}

function loadFile(file) {
  const reader = new FileReader();

  reader.onload = () => {
    try {
      loadState(JSON.parse(reader.result));
    } catch (error) {
      showToast("Не удалось прочитать сохранение");
    }
  };

  reader.readAsText(file);
}

function resetGame() {
  if (
    !confirm(
      "Начать новую кампанию? Текущий прогресс будет заменён."
    )
  ) {
    return;
  }

  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}


// =============================
// УВЕДОМЛЕНИЯ
// =============================

function showToast(message) {
  const toast = $("toast");

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}


// =============================
// ПОДКЛЮЧЕНИЕ ИНТЕРФЕЙСА
// =============================

function bind() {
  $("pauseBtn").onclick = () => {
    setPaused(!state.paused);
  };

  $("dayBtn").onclick = () => {
    tickForced();
  };

  $("speedSelect").onchange = event => {
    state.speed = +event.target.value;

    if (!state.paused) {
      setPaused(false);
    }
  };

  $("saveBtn").onclick = saveFile;

  $("loadBtn").onclick = () => {
    $("loadFile").click();
  };

  $("loadFile").onchange = event => {
    if (event.target.files[0]) {
      loadFile(event.target.files[0]);
    }
  };

  $("resetBtn").onclick = resetGame;

  $("closeModal").onclick = closeModal;

  $("modalBackdrop").onclick = event => {
    if (event.target.id === "modalBackdrop") {
      closeModal();
    }
  };

  $("fitMapBtn").onclick = () => {
    map.fitBounds(
      state.nodes.map(node => [
        node.lat,
        node.lng
      ]),
      { padding: [25, 25] }
    );
  };

  $("labelsToggle").onchange = event => {
    Object.values(markers).forEach(marker => {
      if (event.target.checked) {
        marker.openTooltip();
      } else {
        marker.closeTooltip();
      }
    });
  };

  $("mapLayer").onchange = event => {
    if (event.target.value === "dark") {
      map.removeLayer(lightTiles);
      darkTiles.addTo(map);
    } else {
      map.removeLayer(darkTiles);
      lightTiles.addTo(map);
    }
  };

  document.querySelectorAll(".nav-item").forEach(button => {
    button.onclick = () => {
      document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      panelContent(button.dataset.panel);
    };
  });

  document.querySelectorAll(".intel-tab").forEach(button => {
    button.onclick = () => {
      document.querySelectorAll(".intel-tab").forEach(tab => {
        tab.classList.toggle("active", tab === button);
      });

      $("locationPanel").classList.toggle(
        "hidden",
        button.dataset.tab !== "location"
      );

      $("newsPanel").classList.toggle(
        "hidden",
        button.dataset.tab !== "news"
      );
    };
  });

  $("diplomacyAction").onclick = () => {
    panelContent("diplomacy");
  };

  $("economyAction").onclick = () => {
    panelContent("economy");
  };

  $("briefAction").onclick = () => {
    aiDecision();
    render();

    showToast("Сводка ИИ обновлена");
  };

  $("openEventsBtn").onclick = () => {
    document
      .querySelector('[data-tab="news"]')
      .click();
  };

  $("nextEventBtn").onclick = () => {
    randomEvent();
    render();
  };
}


// =============================
// ЗАПУСК
// =============================

function boot() {
  initMap();
  bind();

  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved) {
    try {
      const data = JSON.parse(saved);

      if (
        confirm(
          "Найдено автосохранение. Продолжить предыдущую кампанию?"
        )
      ) {
        loadState(data);
      } else {
        render();
      }

    } catch (error) {
      render();
    }

  } else {
    addEvent(
      "Начало кампании",
      "1 января 2021 года. Стартовые условия загружены. Изучите карту и показатели государства."
    );

    render();
  }
}

boot();

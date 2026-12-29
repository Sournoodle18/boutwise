const KEY = "boutwise_data";

const demo = {
  username: "Champion",
  users: ["Champion"],
  events: [
    {
      id: "1",
      sport: "BJJ",
      event: "Boutwise Invitational",
      a: "Alex Grappler",
      b: "Jordan Submission",
      date: "2027-01-15T19:00",
      rounds: 3,
      status: "open",
      result: null
    },
    {
      id: "2",
      sport: "Wrestling",
      event: "World Wrestling Showcase",
      a: "Marcus Steel",
      b: "Daniel Storm",
      date: "2027-01-18T18:00",
      rounds: 3,
      status: "open",
      result: null
    },
    {
      id: "3",
      sport: "Muay Thai",
      event: "Striking Championship",
      a: "Niran K.",
      b: "Somchai P.",
      date: "2027-01-20T20:00",
      rounds: 5,
      status: "open",
      result: null
    },
    {
      id: "4",
      sport: "Kickboxing",
      event: "Combat Series",
      a: "Ryan Cross",
      b: "Leo Varga",
      date: "2027-01-25T20:00",
      rounds: 3,
      status: "open",
      result: null
    },
    {
      id: "5",
      sport: "Sambo",
      event: "Sambo Grand Prix",
      a: "Ivan Petrov",
      b: "Alex Morozov",
      date: "2027-01-28T19:00",
      rounds: 3,
      status: "open",
      result: null
    }
  ],
  picks: []
};

let db;

try {
  db = JSON.parse(localStorage.getItem(KEY)) || demo;
} catch {
  db = JSON.parse(JSON.stringify(demo));
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(db));
}

function safe(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function mine() {
  return db.picks.filter(p => p.username === db.username);
}

function score(p, r) {
  if (!r || p.winner !== r.winner) return 0;

  return 10 +
    (p.method === r.method ? 5 : 0) +
    (Number(p.round) === Number(r.round) ? 5 : 0);
}

function total(name) {
  return db.picks.reduce((sum, p) => {
    const event = db.events.find(e => e.id === p.matchId);

    return sum +
      (p.username === name && event?.result
        ? score(p, event.result)
        : 0);
  }, 0);
}

function rankings() {
  return db.users.map(name => ({
    name,
    points: total(name)
  })).sort((a, b) => b.points - a.points);
}

function renderStats() {
  const picks = mine();

  const settled = picks.filter(p =>
    db.events.find(e => e.id === p.matchId)?.result
  );

  const correct = settled.filter(p => {
    const event = db.events.find(e => e.id === p.matchId);
    return event.result.winner === p.winner;
  }).length;

  const rank = rankings().findIndex(
    x => x.name === db.username
  ) + 1;

  document.getElementById("points").textContent = total(db.username);
  document.getElementById("rank").textContent = rank ? "#" + rank : "—";
  document.getElementById("pickCount").textContent = picks.length;

  document.getElementById("accuracy").textContent =
    settled.length
      ? Math.round(correct / settled.length * 100) + "%"
      : "—";
}

function renderEvents() {
  const filter = document.getElementById("filter").value;

  const events = db.events.filter(e =>
    filter === "All" || e.sport === filter
  );

  document.getElementById("eventsList").innerHTML =
    events.map(e => {
      const existing = mine().find(p => p.matchId === e.id);

      return `
        <article class="event-card">
          <div class="event-top">
            <span class="sport-tag">${safe(e.sport)}</span>
            <span>${e.status === "open" ? "OPEN FOR PICKS" : "COMPLETED"}</span>
          </div>

          <p class="muted">${safe(e.event)}</p>

          <div class="competitors">
            <strong>${safe(e.a)}</strong>
            <span class="versus">VS</span>
            <strong>${safe(e.b)}</strong>
          </div>

          <div class="event-meta">
            ${safe(e.date)} · ${e.rounds} rounds
          </div>

          ${
            e.status === "open"
              ? `<button class="gold-button" data-pick="${safe(e.id)}">
                  ${existing ? "EDIT MY PICK" : "MAKE PREDICTION"}
                </button>`
              : `<span class="points">COMPLETED</span>`
          }
        </article>
      `;
    }).join("") || '<p class="muted">No matchups available.</p>';
}

function renderPicks() {
  const list = mine();

  document.getElementById("myPicks").innerHTML =
    list.length
      ? list.slice().reverse().map(p => {
          const e = db.events.find(x => x.id === p.matchId);

          return `
            <div class="pick-row">
              <div>
                <strong>${safe(p.winner)}</strong>
                <div class="muted">${safe(e?.event || "Matchup")}</div>
                <div class="muted">
                  ${safe(p.method)} · Round ${p.round}
                </div>
              </div>

              <span class="points">
                ${e?.result ? score(p, e.result) + " PTS" : "PENDING"}
              </span>
            </div>
          `;
        }).join("")
      : '<p class="muted">Your predictions appear here.</p>';
}

function renderRanking() {
  document.getElementById("ranking").innerHTML =
    rankings().map((u, i) => `
      <div class="rank-row">
        <span class="points">#${i + 1}</span>
        <strong>${safe(u.name)}</strong>
        <span class="points">${u.points} PTS</span>
      </div>
    `).join("");
}

function updateWinners() {
  const e = db.events.find(
    x => x.id === document.getElementById("resultMatch").value
  );

  document.getElementById("resultWinner").innerHTML = e
    ? `<option value="${safe(e.a)}">${safe(e.a)}</option>
       <option value="${safe(e.b)}">${safe(e.b)}</option>`
    : "";
}

function renderAdmin() {
  const select = document.getElementById("resultMatch");
  const previous = select.value;

  select.innerHTML = db.events
    .filter(e => e.status === "open")
    .map(e => `
      <option value="${safe(e.id)}">
        ${safe(e.event)}: ${safe(e.a)} vs ${safe(e.b)}
      </option>
    `).join("");

  if (db.events.some(e => e.id === previous && e.status === "open")) {
    select.value = previous;
  }

  updateWinners();
}

function render() {
  renderStats();
  renderEvents();
  renderPicks();
  renderRanking();
  renderAdmin();
}

function openPick(id) {
  const e = db.events.find(x => x.id === id);

  if (!e || e.status !== "open") return;

  const form = document.getElementById("pickForm");
  const old = mine().find(p => p.matchId === id);

  form.elements.matchId.value = id;

  document.getElementById("pickTitle").textContent =
    e.a + " VS " + e.b;

  document.getElementById("username").value = db.username;

  document.getElementById("winner").innerHTML = `
    <option value="${safe(e.a)}">${safe(e.a)}</option>
    <option value="${safe(e.b)}">${safe(e.b)}</option>
  `;

  document.getElementById("round").innerHTML =
    Array.from({ length: e.rounds }, (_, i) =>
      `<option value="${i + 1}">Round ${i + 1}</option>`
    ).join("");

  form.elements.winner.value = old?.winner || e.a;
  form.elements.method.value = old?.method || "Decision";
  form.elements.round.value = old?.round || 1;

  document.getElementById("pickDialog").showModal();
}

document.getElementById("eventsList").addEventListener("click", e => {
  const button = e.target.closest("[data-pick]");

  if (button) openPick(button.dataset.pick);
});

document.getElementById("filter").addEventListener("change", renderEvents);

document.getElementById("closePick").onclick = () => {
  document.getElementById("pickDialog").close();
};

document.getElementById("pickForm").addEventListener("submit", e => {
  e.preventDefault();

  const data = new FormData(e.currentTarget);

  const event = db.events.find(
    x => x.id === data.get("matchId")
  );

  if (!event || event.status !== "open") return;

  const username = String(data.get("username")).trim().slice(0, 24);
  const winner = data.get("winner");
  const method = data.get("method");
  const round = Number(data.get("round"));

  if (
    !username ||
    ![event.a, event.b].includes(winner) ||
    !method ||
    !Number.isInteger(round) ||
    round < 1 ||
    round > event.rounds
  ) {
    alert("Please check your prediction.");
    return;
  }

  db.username = username;

  if (!db.users.includes(username)) {
    db.users.push(username);
  }

  const pick = {
    matchId: event.id,
    username,
    winner,
    method,
    round
  };

  const index = db.picks.findIndex(
    p => p.matchId === event.id && p.username === username
  );

  if (index >= 0) {
    db.picks[index] = pick;
  } else {
    db.picks.push(pick);
  }

  save();

  document.getElementById("pickDialog").close();
  render();

  alert("Prediction saved!");
});

document.getElementById("addEvent").addEventListener("submit", e => {
  e.preventDefault();

  const d = new FormData(e.currentTarget);

  const a = String(d.get("a")).trim();
  const b = String(d.get("b")).trim();
  const eventName = String(d.get("event")).trim();
  const rounds = Number(d.get("rounds"));

  if (
    !a || !b || !eventName ||
    a.toLowerCase() === b.toLowerCase() ||
    !Number.isInteger(rounds) || rounds < 1 || rounds > 15
  ) {
    alert("Please enter valid matchup details.");
    return;
  }

  db.events.push({
    id: crypto.randomUUID(),
    sport: d.get("sport"),
    event: eventName,
    a,
    b,
    date: d.get("date"),
    rounds,
    status: "open",
    result: null
  });

  save();
  e.currentTarget.reset();
  render();

  alert("Matchup added!");
});

document.getElementById("resultMatch").addEventListener(
  "change",
  updateWinners
);

document.getElementById("resultForm").addEventListener("submit", e => {
  e.preventDefault();

  const d = new FormData(e.currentTarget);

  const event = db.events.find(
    x => x.id === d.get("matchId")
  );

  if (!event || event.status !== "open") return;

  const round = Number(d.get("round"));
  const winner = d.get("winner");
  const method = d.get("method");

  if (
    ![event.a, event.b].includes(winner) ||
    !Number.isInteger(round) ||
    round < 1 ||
    round > event.rounds
  ) {
    alert("Enter a valid result.");
    return;
  }

  if (!confirm("Record the official result?")) return;

  event.result = {
    winner,
    method,
    round
  };

  event.status = "completed";

  save();
  render();

  alert("Results recorded!");
});

document.getElementById("profileButton").onclick = () => {
  document.getElementById("profileName").value = db.username;
  document.getElementById("profileDialog").showModal();
};

document.getElementById("closeProfile").onclick = () => {
  document.getElementById("profileDialog").close();
};

document.getElementById("profileForm").addEventListener("submit", e => {
  e.preventDefault();

  const name = document.getElementById("profileName")
    .value.trim().slice(0, 24);

  if (!name) return;

  if (db.users.some(u =>
    u.toLowerCase() === name.toLowerCase() &&
    u !== db.username
  )) {
    alert("Name already in use.");
    return;
  }

  const old = db.username;

  db.picks.forEach(p => {
    if (p.username === old) p.username = name;
  });

  db.users = db.users.filter(u => u !== old);

  if (!db.users.includes(name)) {
    db.users.push(name);
  }

  db.username = name;

  save();

  document.getElementById("profileDialog").close();
  render();
});

render();

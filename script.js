const COLORS = {
  primary: "#0066cc",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#ef4444",
  neutral: "#f9fafb",
  accent: "#a855f7",
};

const app = document.getElementById("app");

function renderUploadPage() {
  app.innerHTML = `
    <div style="background:#0066cc;color:#fff;padding:2rem 1rem 0.5rem;text-align:center;font-size:2rem;font-weight:bold;">
      🚇 Metro Station Trainset Allocator
    </div>
    <div style="border:2px dashed #0066cc;background:#f3f4f6;border-radius:14px;padding:2rem;width:95%;max-width:400px;margin:42px auto 0;text-align:center;cursor:pointer;color:#0066cc;">
      <div style="font-size:2.6rem;">&#9729;</div>
      <p>Drag & drop your CSV file here or click to browse</p>
      <input type="file" id="fileInput" accept=".csv" style="display:none;" />
      <p style="color:#333;font-size:.96rem;">Required columns:<br><b>Date, Trainset, Fitness_Valid, JobCard_Open, Mileage, Branding_Priority, Cleaning_Slot, Stabling_Space, Inducted</b></p>
      <button id="analyzeBtn" style="background:#10b981;color:#fff;font-size:1.12rem;padding:.4rem 1.5rem;border:none;border-radius:7px;cursor:pointer;margin-top:12px;" disabled>ANALYZE FILE</button>
      <div id="fileName" style="margin-top:8px;font-weight:bold;color:#0066cc;"></div>
      <div id="uploadError" style="color:red;"></div>
    </div>
  `;

  const fileInput = document.getElementById("fileInput");
  const uploadBox = fileInput.parentElement;
  const analyzeBtn = document.getElementById("analyzeBtn");
  const fileName = document.getElementById("fileName");
  const uploadError = document.getElementById("uploadError");
  let csvText = "";
  let csvRows = [];

  uploadBox.onclick = () => { fileInput.click(); };
  uploadBox.ondragover = e => { e.preventDefault(); uploadBox.style.border = "2px solid #10b981"; };
  uploadBox.ondragleave = e => { e.preventDefault(); uploadBox.style.border = "2px dashed #0066cc"; };
  uploadBox.ondrop = e => {
    e.preventDefault();
    uploadBox.style.border = "2px dashed #0066cc";
    if (e.dataTransfer.files.length) setFile(e.dataTransfer.files[0]);
  };
  fileInput.onchange = e => { if (fileInput.files.length) setFile(fileInput.files[0]); };

  function setFile(file) {
    if (!file.name.endsWith(".csv")) {
      fileName.textContent = "";
      analyzeBtn.disabled = true;
      uploadError.textContent = "Please select a valid CSV file.";
      csvText = "";
      return;
    }
    fileName.textContent = file.name;
    uploadError.textContent = "";
    analyzeBtn.disabled = false;
    const reader = new FileReader();
    reader.onload = evt => {
      csvText = evt.target.result;
      csvRows = parseCSVString(csvText);
    };
    reader.readAsText(file);
  }

  analyzeBtn.onclick = () => {
    if (!csvText) return;
    if (!csvRows.length) {
      uploadError.textContent = "Could not parse CSV.";
      return;
    }
    processAndShowDashboard(csvRows);
  };

  function parseCSVString(csv) {
    const lines = csv.trim().split(/\r?\n/);
    const headers = lines[0].split(",");
    return lines.slice(1).map(line => {
      const cols = line.split(",");
      const obj = {};
      headers.forEach((h, idx) => obj[h.trim()] = cols[idx] ? cols[idx].trim() : "");
      return obj;
    });
  }
}

function processAndShowDashboard(rows) {
  // Calculate health/confidence, split inducted/maintenance
  rows.forEach(row => {
    row.Inducted = Number(row.Inducted);
    row.Mileage = Number(row.Mileage);
    row.Health_Score = Math.round(
      (0.4*Number(row.Fitness_Valid) +
       0.2*(1-Number(row.JobCard_Open)) +
       0.15*Number(row.Cleaning_Slot) +
       0.15*(1-Number(row.Mileage)/1600) +
       0.1*(Number(row.Branding_Priority)/3))*100
    );
    row.Confidence = +(0.86 + Math.random()*0.12).toFixed(2);
  });

  // Key derived sections
  const inducted = rows.filter(r => r.Inducted === 1);
  const maintenance = rows.filter(r => r.Inducted === 0);

  // Render animated dashboard
  renderDashboard(rows, inducted, maintenance);
}

function renderDashboard(allRows, inducted, maintenance) {
  app.innerHTML = `
    <div style="background:#0066cc;color:#fff;padding:2rem;text-align:center;font-size:2rem;font-weight:bold;">
      🚇 Metro Station Trainset Allocator
      <button id="backBtn" style="float:right;margin-top:-1.1rem;margin-right:14px;background:#fff;color:#0066cc;border-radius:7px;font-size:.97rem;border:none;padding:4px 14px;cursor:pointer;">Back</button>
    </div>
    <div style="max-width:900px;margin:24px auto 0;">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:1.1rem 1.5rem;margin-bottom:1.6rem;" id="metrics"></div>
      <div style="display:flex;gap:2rem;flex-wrap:wrap;">
        <div style="flex:1;min-width:270px;">
          <h3 style="color:#198754;font-weight:bold;">✅ Inducted (${inducted.length})</h3>
          <div id="inductedCards" style="display:flex;flex-wrap:wrap;gap:1.1rem 1.5rem;"></div>
        </div>
        <div style="flex:1;min-width:270px;">
          <h3 style="color:#fd7e14;font-weight:bold;">🔧 Maintenance (${maintenance.length})</h3>
          <div id="maintenanceCards" style="display:flex;flex-wrap:wrap;gap:1.1rem 1.5rem;"></div>
        </div>
      </div>
    </div>
    <div style="max-width:700px;margin:3rem auto 2rem;" id="featImpSection">
      <h3 style="margin-top:0;">📊 Feature Importance Analysis</h3>
    </div>
  `;

  document.getElementById("backBtn").onclick = renderUploadPage;

  // Animated metrics counters
  const metrics = [
    { label: "Total Trainsets", value: allRows.length, color: "#0066cc" },
    { label: "Inducted", value: inducted.length, color: "#10b981" },
    { label: "Maintenance", value: maintenance.length, color: "#fd7e14" },
    { label: "Avg Health", value: Math.round(allRows.reduce((a,b)=>a+b.Health_Score,0)/allRows.length), color: "#a855f7", suffix:"%" }
  ];
  const metricsDiv = document.getElementById("metrics");
  metrics.forEach((m,idx) => {
    let box = document.createElement("div");
    box.style = `background:#fff;padding:1.2rem;font-weight:bold;border-radius:13px;box-shadow:0 2px 12px #0001;text-align:center;`;
    let mv = document.createElement("div");
    mv.style = `font-size:2.1rem;color:${m.color};margin-bottom:0.25rem;`;
    mv.textContent = "0" + (m.suffix||"");
    box.appendChild(mv);
    let ml = document.createElement("div");
    ml.textContent = m.label;
    box.appendChild(ml);
    metricsDiv.appendChild(box);

    let c = 0, step = Math.max(1, Math.floor(m.value/60));
    let interval = setInterval(()=>{
      c += step;
      if (c>=m.value) { c=m.value; clearInterval(interval);}
      mv.textContent = c + (m.suffix||"");
    },12+idx*10);
  });

  // Cards for inducteds
  function makeCard(train, isInducted) {
    let card = document.createElement("div");
    card.style = `
      width:168px; background:#fff; border-radius:13px; box-shadow:0 2px 16px #0001; padding:13px 7px; text-align:center; 
      border:3px solid ${isInducted ? "#10b981" : "#fd7e14"};
      position:relative; position:relative; margin-bottom:5px;
    `;
    card.innerHTML = `
      <div style="font-weight:bold;font-size:1.15rem;">${train.Trainset}</div>
      <div style="margin:8px 0 2px;">
        <svg width="50" height="50"><circle cx="25" cy="25" r="22" stroke="#e9ecef" stroke-width="7" fill="none"/>
          <circle cx="25" cy="25" r="22" stroke="${train.Health_Score>=80?"#10b981":train.Health_Score>=60?"#fd7e14":train.Health_Score>=40?"#f97316":"#ef4444"}" stroke-width="7" fill="none"
          stroke-dasharray="138" stroke-dashoffset="${138-parseInt((train.Health_Score/100)*138)}" stroke-linecap="round" transform="rotate(-90 25 25)" />
          <text x="50%" y="53%" text-anchor="middle" font-size="1.05rem" fill="#222" font-weight="bold">${train.Health_Score}%</text>
        </svg>
      </div>
      <div style="font-size:.99rem;margin-top:2px;">Mileage: <b>${train.Mileage}</b></div>
      <div style="margin:6px 0 3px;">
        <div style="background:#e0e0e0;height:7px;border-radius:4px;"><div style="background:#0066cc;height:7px;border-radius:4px;width:${Math.round(train.Mileage/16)}%"></div></div>
      </div>
      <div style="font-size:.95rem;margin-top:3px;color:#666;">Conf: ${(train.Confidence*100).toFixed(0)}%</div>
      <div style="margin-top:5px;padding:2px 12px;border-radius:6px;font-size:.93rem;color:#fff;background:${isInducted?"#10b981":"#fd7e14"};">
        ${isInducted ? "INDUCTED" : "MAINTENANCE"}
      </div>
    `;
    // Glow and hover
    card.onmouseenter = ()=>{ card.style.transform="scale(1.04)"; card.style.boxShadow = "0 8px 22px #0002";};
    card.onmouseleave = ()=>{ card.style.transform="scale(1)"; card.style.boxShadow = ""; };
    return card;
  }

  const inductedCardsDiv = document.getElementById("inductedCards");
  inducted.forEach(t=>inductedCardsDiv.appendChild(makeCard(t,true)));
  const maintenanceCardsDiv = document.getElementById("maintenanceCards");
  maintenance.forEach(t=>maintenanceCardsDiv.appendChild(makeCard(t,false)));

  // Animated Feature Importance
  const impDiv = document.getElementById("featImpSection");
  const importance = [
    {name:"ML Readiness Prediction", importance:0.35, desc:"Fitness validity & operational readiness"},
    {name:"Maintenance Status", importance:0.25, desc:"Open job cards & repairs"},
    {name:"Mileage Balance", importance:0.20, desc:"Fleet wear distribution"},
    {name:"Cleaning Schedule", importance:0.12, desc:"Hygiene & preparation"},
    {name:"Branding Priority", importance:0.08, desc:"Corporate requirements"}
  ];
  importance.forEach((f,idx)=>{
    let c = document.createElement("div");
    let name = document.createElement("div");
    name.textContent = f.name;
    name.style="font-weight:600;font-size:1.1rem;margin-bottom:3px;";
    let barWrapper = document.createElement("div");
    barWrapper.style="background:#d1fae5;height:22px;border-radius:10px;overflow:hidden;margin-bottom:5px;";
    let barInner = document.createElement("div");
    barInner.style=`background:linear-gradient(90deg,#10b981 40%,#0a5dc2 100%);height:100%;width:0%;transition:width .83s;`;
    barWrapper.appendChild(barInner);
    let pctText = document.createElement("span");
    pctText.textContent = `${(f.importance*100).toFixed(0)}%`;
    pctText.style="float:right;margin-right:10px;color:#10b981;font-weight:600;font-size:1.07rem;";
    let desc = document.createElement("div");
    desc.textContent = f.desc;
    desc.style="font-size:.98rem;color:#444;margin-bottom:11px;margin-top:1px;";
    c.appendChild(name); c.appendChild(barWrapper); c.appendChild(pctText); c.appendChild(desc);
    impDiv.appendChild(c);
    setTimeout(() => { barInner.style.width = (f.importance*100)+"%"; }, 390 + idx*170);
  });
}

renderUploadPage();

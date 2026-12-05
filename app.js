(() => {
  const LS_MEM_KEY = "dtt_memory_v3";
  const LS_ACTIVE_KEY = "dtt_active_v2";
  const LS_DAY_KEY = "dtt_day_v2";
  const LS_TRAIN_COUNT_KEY = "dtt_train_count_v1";
  const LS_PROGRESS_COUNT_KEY = "cw_progression_full_count_v1";
  const LS_FULL_STREAK_KEY = "dtt_full_streak_v1";
  const LS_PRACTICE_MODE_KEY = "cw_practice_mode_v1";
  const LS_TRAINING_STYLE_KEY = "cw_training_style_v1";
  const CAPACITY_RHYTHM_KEY = "pos_capacity_rhythm_v1";
  const CAPACITY_BELL_KEY = "pos_capacity_bell_v1";
  const PRACTICE_FORMAT_KEY = "pos_practice_format_v1";
  const LS_KB_ONLY_KEY = "cw_kb_only_v1";
  const LS_HYPERTROPHY_QUEUE_KEY = "cw_hypertrophy_queue_v1";
  const LS_BELL_LEVEL_KEY = "cw_bell_level_v1";
  const LS_START_CALIBRATION_KEY = "wotb_start_calibration_v1";
  const LS_ONBOARDING_KEY = "wotb_onboarding_v1";
  const LS_ZEN_SECONDS_KEY = "wotb_zen_seconds_v1";
  const LS_LESSON_DAY_KEY = "cw_lesson_day_v3";
  const LS_LESSON_TODAY_KEY = "cw_lesson_today_v3";
  const LS_EXERCISE_SETTINGS_KEY = "wotb_exercise_settings_v1";
  const LS_BENCHMARK_CYCLE_KEY = "wotb_benchmark_cycle_v2";
  const LS_BENCHMARK_HISTORY_KEY = "wotb_benchmark_history_v2";
  const LS_BENCHMARK_DRAFT_KEY = "wotb_benchmark_draft_v2";
  const LS_BENCHMARK_NUDGE_KEY = "wotb_benchmark_nudge_v2";
  const LS_CURRENT_BELL_KEY = "wotb_current_bell_kg_v2";
  const LS_BENCHMARK_REST_UNTIL_KEY = "wotb_benchmark_rest_until_v2";
  const LS_CALIBRATION_HISTORY_KEY = "wotb_calibration_history_v2";

  const DUR = { carrySec: 5*60, zone2Sec: 20*60, mobilitySec: 25*60 };

  const EXTRA_POOLS = {
    core: [
      "Crunch",
      "Reverse Crunch",
      "Side Bend",
      "(Half-Kneeling) Windmill",
      "Bent Press",
      "Wood Chopper"
    ],
    hypertrophy: [
      "Bicep Curl",
      "Tricep Extension",
      "Lateral Raise",
      "Rear Delt Fly",
      "Calf Raise"
    ]
  };

  const LIB = {
    squat: { label:"Squat", subcats:{
      symmetric:{ label:"Symmetric", exercises:["Goblet Squat","Double Front Squat","Hack Squat"] },
      asymmetric:{ label:"Asymmetric", exercises:["Reverse Lunge","Side Lunge / Cossack","Bulgarian Split Squat"] },
      singleleg:{ label:"Single Leg", exercises:["Step-up","Skater Squat","Box Pistol"] },
    }},
    hinge: { label:"Hinge", subcats:{
      symmetric:{ label:"Symmetric", exercises:["Double Deadlift","Double Clean","Double Hip Thrust"] },
      asymmetric:{ label:"Asymmetric", exercises:["B-Stance Deadlift","Staggered Good Morning","B-Stance Hip Thrust"] },
      singleleg:{ label:"Single Leg", exercises:["Single-Leg Deadlift","Single-Leg Hip Thrust"] },
    }},
    push: { label:"Push", subcats:{
      horizontal:{ label:"Horizontal", exercises:["Bridge Floor Press","Push-Up"] },
      vertical:{ label:"Vertical", exercises:["Military Press","Half-Kneeling Press","Top-Down Press"] },
    }},
    pull: { label:"Pull", subcats:{
      horizontal:{ label:"Horizontal", exercises:["Wide Row","Small Row","Gorilla Row"] },
      vertical:{ label:"Vertical", exercises:["Chin-up","Pull-up","False-Grip Pull-up"] },
    }}
  };

  // A Finisher is deliberately a separate, optional part of the practice.
  // Older records can still contain the retired carry names and Get-Up carry.
  const FINISHER_CARRIES = ["Farmer Carry","Front Rack Carry","Overhead Carry"];
  const FINISHER_BALLISTIC_PULL = ["Two-Arm Swing","One-Arm Swing","Snatch"];
  const FINISHER_BALLISTIC_PUSH = ["Jerk","Push Press","Double Long Cycle"];
  const FINISHER_KINDS = ['carry', 'ballistic-pull', 'ballistic-push'];
  const FINISHER_ROTATION_KEY = 'pos_finisher_rotation_v1';
  const FINISHER_MINUTES_KEY = 'pos_finisher_minutes_v1';
  function getFinisherMinutes(){const value=Number(localStorage.getItem(FINISHER_MINUTES_KEY));return [6,8,10].includes(value)?value:8;}
  function finisherKindLabel(kind){return kind==='ballistic-pull'?'Ballistic Pull':kind==='ballistic-push'?'Ballistic Push':'Loaded Carry';}
  function finisherPool(kind){return kind==='ballistic-pull'?FINISHER_BALLISTIC_PULL:kind==='ballistic-push'?FINISHER_BALLISTIC_PUSH:FINISHER_CARRIES;}
  function chooseFinisherName(kind, completed){
    const pool = finisherPool(kind);
    const last = completed.find(record => record.finisher.kind === kind)?.finisher.name;
    if (kind === 'ballistic-pull') {
      const gaps = ['One-Arm Swing', 'Snatch'].map(name => {
        const index = completed.findIndex(record => record.finisher.name === name);
        return {name, gap: index < 0 ? Infinity : index};
      });
      const longest = Math.max(...gaps.map(item => item.gap));
      if (longest >= 4) return choice(gaps.filter(item => item.gap === longest).map(item => item.name));
    }
    return choice(pool.filter(name => name !== last));
  }
  function formatFinisherReps(rounds){
    if(!rounds?.some(Number.isInteger))return '';
    if(rounds.every(n=>n===rounds[0]))return rounds.length+' × '+rounds[0]+' reps';
    return rounds.map(n=>n??'—').join(' · ')+' reps';
  }
  function previousFinisherReps(name){
    const rounds=readLogbook().filter(record=>record.kind==='training'&&record.finisher?.name===name&&record.finisher.status==='completed'&&Array.isArray(record.finisher.setReps)&&record.finisher.setReps.some(Number.isInteger)).sort((a,b)=>b.completedAt-a.completedAt)[0]?.finisher?.setReps;
    return rounds?'Previous: '+formatFinisherReps(rounds):'';
  }
  function createFinisher(){
    const records = completedKettlebellRecords().filter(r => FINISHER_KINDS.includes(r.finisher?.kind));
    const finishTime = r => r.finisher.completedAt ?? r.completedAt;
    const completed = records.filter(r => r.finisher.status === 'completed').sort((a,b) => finishTime(b) - finishTime(a));
    const last = completed[0];
    const saved = loadJSON(FINISHER_ROTATION_KEY) || {};
    // Old versions moved the cursor when saving the circuit. Recover the actual turn from the log.
    let next = [0,1,2].includes(saved.next) ? saved.next : 0;
    if (last) next = (FINISHER_KINDS.indexOf(last.finisher.kind) + 1) % FINISHER_KINDS.length;
    else if (records.length) next = FINISHER_KINDS.indexOf(records[0].finisher.kind);
    const kind = FINISHER_KINDS[next];
    let name = saved.pendingName;
    if (saved.lastSessionId !== last?.id || saved.next !== next || !finisherPool(kind).includes(name)) {
      const offered = records.find(r => r.finisher.kind === kind && r.finisher.status !== 'completed' &&
        (!last || r.completedAt >= finishTime(last)) && finisherPool(kind).includes(r.finisher.name));
      name = offered?.finisher.name ?? chooseFinisherName(kind, completed);
      saveJSON(FINISHER_ROTATION_KEY, {next, pendingName:name, lastSessionId:last?.id});
    }
    return {kind, name, rotationIndex:next, minutes:getFinisherMinutes()};
  }
  const UNILATERAL_EXERCISES = new Set([
    "Reverse Lunge","Side Lunge / Cossack","Bulgarian Split Squat","Step-up","Skater Squat","Box Pistol",
    "Single-Leg Deadlift","B-Stance Deadlift","B-Stance Hip Thrust","Single-Leg Hip Thrust","One-Arm Swing","Hand-to-Hand Swing","Jerk","Push Press",
    "Floor Press","Military Press","Half-Kneeling Press","Top-Down Press",
    "Wide Row","Small Row","Gorilla Row","Snatch","High Pull"
  ]);

  const RECOVERY_ROUTINES = [
    {id:'Lpn4YHoIcfU',title:'30 Minute Full Body Active Recovery Routine (Kettlebell Only)',maker:'MAN Sports'},
    {id:'UBs1RMJ5otQ',title:'10 Minute Kettlebell Mobility Flow (Full Body)',maker:'Hero Movement'},
    {id:'7mGYQ1exXYA',title:'Flexible Steel Mobility and Flexibility Complex',maker:'Hardstyle Kettlebell Pro'}
  ];
  const MOBILITY_PLANS = {
    kettlebell:{title:'Loaded Kettlebell Mobility',items:['30s Arm Bar','2/3 Bent Arm Bar','3/5 Rib Pull','3/5 Bretzel','3/5 Windmill','3/3 Bent Press','5/10 Pump Stretch','5/10 Tactical Frog','5/10 Cat-Cow','10 Overhead Hip Flexor Stretch','5 Prying Goblet Squat','3/5 Cossack Squat','5/10 Good Morning Hamstring Stretch','5/10 Kettlebell Pullover','3/5 Get-Up High Bridge','5 Tall Kneeling Halo','3 Tall Kneeling Rotations']},
    general:{title:'General Mobility',groups:[['Hips',['Figure 4 position / Figure 4 lunge / Half heel sit','Z position switches and Z position side roll','Hip openers · prone to Get-Up to Bridge']],['Shoulders',['The Egyptian · seated, pike, prone','S movement · seated, pike, prone','Figure 8 in crawl · 6 point and 4 point','Crawl to crab','Pike to tabletop']],['Ankles',['Ankle series · up and down, in and out, rotations','Figure 8s · toes and ankle','Snail','Crawl-frog-crab transitions']],['Spine & Neck',['Supine neck rolls · left to right','Hand on knee rolling','Segmental rolling · neck, arms and legs','Forwards and backwards rolling']],['Wrists',['Finger waves','Hand circles','Tea pot']]]}
  };
  function recoveryRoutineLabel(id){const r=RECOVERY_ROUTINES.find(r=>r.id===id);return r?r.title+' · '+r.maker:id==='own'?'My own recovery':'';}
  function validRecoveryRoutine(id){return id==='own'||RECOVERY_ROUTINES.some(r=>r.id===id);}

  const leftCard = document.getElementById("leftCard");
  const rightInner = document.getElementById("rightInner");
  const btnMain = document.getElementById("btnMain");
  const btnInstall = document.getElementById("btnInstall");
  const btnReset = document.getElementById("btnReset");
  const wakeStatus = document.getElementById("wakeStatus");
  const modePill = document.getElementById("modePill");
  const kbOnlyPill = document.getElementById("kbOnlyPill");

  // --- Date key
  function todayKey(){
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth()+1).padStart(2,"0");
    const da = String(d.getDate()).padStart(2,"0");
    return `${y}-${m}-${da}`;
  }

  // --- Persist helpers
  function loadJSON(k){ try{ const r = localStorage.getItem(k); return r? JSON.parse(r) : null; }catch{ return null; } }
  function saveJSON(k,v){ localStorage.setItem(k, JSON.stringify(v)); }

  function getKettlebellOnly(){ return false; }

  function saveKettlebellOnly(on){
    localStorage.setItem(LS_KB_ONLY_KEY, on ? "1" : "0");
  }
  function updateKettlebellOnlyPill(){ if(kbOnlyPill) kbOnlyPill.style.display="none"; }

  function getExtraPool(type){
    return (EXTRA_POOLS[type] || EXTRA_POOLS.core).slice();
  }

  function getTodayLesson(){
    if(window.BellWidget){
      try {
        const lesson = BellWidget.getLesson(
          localStorage.getItem(LS_LESSON_DAY_KEY) || "",
          localStorage.getItem(LS_LESSON_TODAY_KEY) || "",
          localStorage.getItem(LS_LESSON_KEY) || "[]");
        localStorage.setItem(LS_LESSON_DAY_KEY, todayKey());
        localStorage.setItem(LS_LESSON_TODAY_KEY, lesson);
        return lesson;
      } catch(e) { /* Browser lesson selection remains a fallback. */ }
    }
    const today = todayKey();
    const cachedDay = localStorage.getItem(LS_LESSON_DAY_KEY);
    const cachedLesson = localStorage.getItem(LS_LESSON_TODAY_KEY);
    if(cachedDay === today && LESSONS.includes(cachedLesson)){
      return cachedLesson;
    }
    const lesson = drawLesson();
    localStorage.setItem(LS_LESSON_DAY_KEY, today);
    localStorage.setItem(LS_LESSON_TODAY_KEY, lesson);
    return lesson;
  }

  function getPracticeMode(){ return "progression"; }

  function savePracticeMode(mode){
    localStorage.setItem(LS_PRACTICE_MODE_KEY, "progression");
  }
  function getTrainingStyle(){
    const saved=localStorage.getItem(LS_TRAINING_STYLE_KEY);
    // Keep the stored style identifier compatible with earlier releases and backups.
    return saved==='capacity'||saved==='hypertrophy'?'capacity':'strength';
  }

  function saveTrainingStyle(style){
    localStorage.setItem(LS_TRAINING_STYLE_KEY, style==='capacity'?'capacity':'strength');
  }
  function practiceFormatSettings(){
    const saved=loadJSON(PRACTICE_FORMAT_KEY)||{};
    return {format:['standard','emom','sets'].includes(saved.format)?saved.format:'standard',emomMinutes:[12,18,24,30].includes(saved.emomMinutes)?saved.emomMinutes:18};
  }
  function savePracticeFormatSettings(value){
    const format=['standard','emom','sets'].includes(value?.format)?value.format:'standard';
    const emomMinutes=[12,18,24,30].includes(Number(value?.emomMinutes))?Number(value.emomMinutes):18;
    saveJSON(PRACTICE_FORMAT_KEY,{format,emomMinutes});
  }
  function emomCircuitSeconds(checks,settings=practiceFormatSettings()){const minutes=settings.emomMinutes;return Math.min(minutes,checks===2?18:minutes)*60;}
  function isEmomActive(active){return active?.emom?.enabled===true;}
  function isEmomCapacity(active){return false;}
  function isUnilateralExercise(name){return UNILATERAL_EXERCISES.has(name);}
  function capacityBellEnabled(){return loadJSON(CAPACITY_BELL_KEY)?.enabled===true;}
  function setCapacityBellEnabled(enabled){saveJSON(CAPACITY_BELL_KEY,{enabled:!!enabled});}
  function capacityBellKg(){return Math.max(4,getCurrentBellKg()-4);}
  function strengthRotation(){
    return loadJSON(CAPACITY_RHYTHM_KEY)||{enabled:false,completed:0,lastSessionId:null};
  }
  function sessionFocus(modality='kettlebell'){
    const path=getTrainingStyle(),rotation=strengthRotation();
    const rotationDay=modality==='kettlebell'&&path==='strength'&&rotation.enabled&&rotation.completed>=4;
    return {trainingStyle:rotationDay?'capacity':path,rotationDay:!!rotationDay,
      bellKg:rotationDay&&capacityBellEnabled()?capacityBellKg():getCurrentBellKg()};
  }
  function advanceStrengthRotation(active){
    const rotation=strengthRotation();
    if(!rotation.enabled||getTrainingStyle()!=='strength'||(active.modality||'kettlebell')!=='kettlebell'||
       !['FULL','MINI'].includes(active.mode)||active.phase!=='TRAINING'||rotation.lastSessionId===active.id)return;
    if(!active.rotationDay&&active.trainingStyle!=='strength')return;
    saveJSON(CAPACITY_RHYTHM_KEY,{enabled:true,completed:active.rotationDay?0:Math.min(4,rotation.completed+1),lastSessionId:active.id});
  }
  function getBellLevel(){
    const n = Number(localStorage.getItem(LS_BELL_LEVEL_KEY));
    return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  }
  function saveBellLevel(n){
    localStorage.setItem(LS_BELL_LEVEL_KEY, String(Math.max(0, Math.round(Number(n) || 0))));
  }
  function getCurrentBellKg(){
    const saved = Number(localStorage.getItem(LS_CURRENT_BELL_KEY));
    if(Number.isFinite(saved) && saved >= 4) return Math.round(saved);
    return 16 + (getBellLevel() * 4);
  }
  function saveCurrentBellKg(value){
    const kg = Math.max(4, Math.min(92, Math.round(Number(value) || 16)));
    localStorage.setItem(LS_CURRENT_BELL_KEY, String(kg));
    return kg;
  }
  const EXERCISE_IMAGE_SLUGS = new Set([
    "wide-row",
    "small-row",
    "gorilla-row",
    "false-grip-pull-up",
    "pull-up",
    "chin-up",
    "top-down-press",
    "half-kneeling-press",
    "military-press",
    "get-up-sit-up",
    "push-up",
    "bridge-floor-press",
    "high-pull",
    "double-clean",
    "snatch",
    "viking-push-press",
    "push-jerk",
    "double-push-press",
    "hand-to-hand-swing",
    "two-arm-swing",
    "one-arm-swing",
    "single-leg-hip-thrust",
    "b-stance-hip-thrust",
    "hip-thrust",
    "double-sumo-deadlift",
    "b-stance-deadlift",
    "single-leg-deadlift",
    "box-pistol",
    "skater-squat",
    "step-up",
    "bulgarian-split-squat",
    "side-lunge-cossack",
    "reverse-lunge",
    "hack-squat",
    "goblet-squat",
    "double-front-squat",
    "front-rack-march",
    "cook-drill-march",
    "get-up",
    "overhead-carry",
    "suitcase-carry",
    "front-rack-carry",
    "crunch",
    "reverse-crunch",
    "side-bend",
    "half-kneeling-windmill",
    "wood-chopper",
    "bicep-curl",
    "tricep-extension",
    "lateral-raise",
    "rear-delt-fly",
    "calf-raise"
  ]);
  function exerciseSlug(name){
    return String(name || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/\//g, " ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  function exerciseImageSrc(name){
    if(name === "(Half-Kneeling) Windmill")name="Half-Kneeling Windmill";
    if(name === "Bridge Double Floor Press")name="Bridge Floor Press";
    if(name === "Dead-Stop Swing")name="Two-Arm Swing";
    const slug = exerciseSlug(name);
    return EXERCISE_IMAGE_SLUGS.has(slug) ? `ex-${slug}.webp` : null;
  }
  function escapeHTML(value){
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function loadExerciseSettings(){ return {disabled:{},replacements:{}}; }

  function saveExerciseSettings(settings){
    saveJSON(LS_EXERCISE_SETTINGS_KEY, {
      disabled: settings.disabled || {},
      replacements: settings.replacements || {}
    });
  }
  function isExerciseAvailable(name, settings = loadExerciseSettings()){
    return settings.disabled?.[name] !== true;
  }
  function customExerciseName(name, settings = loadExerciseSettings()){
    if(getPracticeMode() === "progression") return name;
    const value = String(settings.replacements?.[name] || "").trim();
    return value ? value.slice(0, 80) : name;
  }
  function availableFrom(list, settings = loadExerciseSettings()){
    return list.filter(name => isExerciseAvailable(name, settings));
  }
  function exerciseAvailabilityGroups(){
    const groups = [];
    for(const patternKey of Object.keys(LIB)){
      groups.push({
        label: LIB[patternKey].label,
        subgroups: Object.keys(LIB[patternKey].subcats).map(subcatKey => ({
          label: LIB[patternKey].subcats[subcatKey].label,
          exercises: LIB[patternKey].subcats[subcatKey].exercises.slice()
        }))
      });
    }
    groups.push({ label:"Finisher", subgroups:[{ label:"Loaded Carry", exercises:FINISHER_CARRIES.slice() },{ label:"Ballistic Pull", exercises:FINISHER_BALLISTIC_PULL.slice() },{ label:"Ballistic Push", exercises:FINISHER_BALLISTIC_PUSH.slice() }] });
    groups.push({ label:"Extras", subgroups:[
      { label:"Core", exercises:EXTRA_POOLS.core.slice() },
      { label:"Accessories", exercises:EXTRA_POOLS.hypertrophy.slice() }
    ] });
    return groups;
  }
  function openExercisePreview(name, src){
    if(!src) return;
    openModal({
      title: name,
      text: "End position visual reminder.",
      bodyHTML: `<div class="exercise-preview"><img src="${src}" alt="${name} end position"></div>`,
      actionsHTML: `<button id="btnExercisePreviewClose" class="btn primary">Close</button>`
    });
    document.getElementById("btnExercisePreviewClose").addEventListener("click", () => closeModal());
  }
  const CIRCUIT_MINUTES_KEY = "wotb_circuit_minutes_v1";
  function getCircuitMinutes(){
    const value=Number(localStorage.getItem(CIRCUIT_MINUTES_KEY));
    return [15,20,25,30].includes(value) ? value : 20;
  }
  function getCircuitSeconds(checks){
    return (checks===2 ? Math.min(getCircuitMinutes(),20) : getCircuitMinutes())*60;
  }

  function isBallisticItem(item){
    const name=item?.baseExercise || item?.exercise;
    // Clean is trained as a strength lift in both Path styles.
    if(name === "Double Clean") return false;
    return !!item && (item.subcatKey === "ballistic" || isBallisticExtraExercise(name));
  }
  const DOUBLE_BELL_EXERCISES = new Set(["Double Sumo Deadlift","Double Deadlift","Double Front Squat","Double Clean","Double Hip Thrust","Double Long Cycle","Double Push Press"]);
  function bellPrescription(name,bellKg=getCurrentBellKg()){return DOUBLE_BELL_EXERCISES.has(name) ? " · 2 × "+bellKg+" kg" : "";}
  function formatPrescription(item, trainingStyle){
    const ballistic = isBallisticItem(item);
    if(trainingStyle === "strength") return ballistic ? "5-10 reps" : "3-5 reps";
    if(trainingStyle === "capacity" || trainingStyle === "hypertrophy") return ballistic ? "10-20 reps" : "6-12 reps";
    return `${ballistic ? 10 : 5} reps`;
  }
  function formatMiniPrescription(item, trainingStyle){
    return `1 set - ${formatPrescription(item, trainingStyle)}`;
  }
  function isBallistic(subcatKey){
    return subcatKey === "ballistic";
  }

  function isBallisticExtraExercise(name){
    const ex = String(name || "").toLowerCase();
    return ex.includes("mace") || ex.includes("swing") || ex.includes("cast") || ex.includes("10-2") || ex.includes("pendulum") || ex.includes("high pull") || ex.includes("clean") || ex.includes("snatch") || ex.includes("push press") || ex.includes("jerk");
  }
  function formatExtraPrescription(name){
    if(name === "Bent Press") return "2 x 3-5";
    if(name === "Half-Kneeling Windmill" || name === "(Half-Kneeling) Windmill") return "2 x 5-8";
    return "2 x 10-15";
  }

  // --- Practice session counter
  function loadTrainCount(){
    const count=loadJSON(LS_TRAIN_COUNT_KEY)||{n:0};
    // Discard the retired session-threshold marker without changing the counter.
    const legacyMarker='checkpointDone';
    if(Object.hasOwn(count,legacyMarker)){delete count[legacyMarker];saveJSON(LS_TRAIN_COUNT_KEY,count);}
    return count;
  }
  function saveTrainCount(v){ saveJSON(LS_TRAIN_COUNT_KEY, v); }
  function loadProgressCount(){ return loadJSON(LS_PROGRESS_COUNT_KEY) || { n: 0 }; }
  function saveProgressCount(v){ saveJSON(LS_PROGRESS_COUNT_KEY, v); }

  function loadFullStreak(){ return loadJSON(LS_FULL_STREAK_KEY) || { n: 0 }; }
  function saveFullStreak(v){ saveJSON(LS_FULL_STREAK_KEY, v); }

  function updateTrainPill(){
    const tc = loadTrainCount();
    const n = tc.n || 0;
    const el = document.getElementById("trainPill");
    if(!el) return;
    el.innerHTML = `Practice: <strong>${n}</strong>`;
  }

  function initTrainPillEditor(){
    const el = document.getElementById("trainPill");
    if(!el || el.dataset.longpressBound === "1") return;
    el.dataset.longpressBound = "1";

    let pressTimer = null;
    let longPressTriggered = false;

    const clearPressTimer = () => {
      if(pressTimer){
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    };

    const openCountEditor = () => {
      longPressTriggered = true;
      const current = (loadTrainCount().n || 0);
      const raw = window.prompt("Set Practice counter (0-999):", String(current));
      if(raw === null) return;
      const parsed = Number(raw);
      if(!Number.isFinite(parsed)) return;
      const next = Math.max(0, Math.min(999, Math.round(parsed)));
      const tc = loadTrainCount();
      tc.n = next;
      saveTrainCount(tc);
      updateTrainPill();
      try{ maybeShowBellTestReminder(); }catch{}
    };

    const startPress = () => {
      clearPressTimer();
      longPressTriggered = false;
      pressTimer = setTimeout(openCountEditor, 700);
    };

    const endPress = (e) => {
      if(longPressTriggered && e){
        e.preventDefault();
        e.stopPropagation();
      }
      clearPressTimer();
      setTimeout(() => { longPressTriggered = false; }, 0);
    };

    el.addEventListener("touchstart", startPress, { passive: true });
    el.addEventListener("touchend", endPress);
    el.addEventListener("touchcancel", endPress);
    el.addEventListener("mousedown", startPress);
    el.addEventListener("mouseup", endPress);
    el.addEventListener("mouseleave", endPress);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // --- Minimal modal (confirm + Bell Test reminder)
  const appModal = document.getElementById("appModal");
  const modalTitleEl = document.getElementById("modalTitle");
  const modalTextEl = document.getElementById("modalText");
  const modalBodyEl = document.getElementById("modalBody");
  const modalActionsEl = document.getElementById("modalActions");

  let modalReturnFocus = null;
  function closeModal(){
    if(!appModal) return;
    appModal.classList.remove("show");
    document.body.classList.remove("modal-visible");
    document.querySelector(".wrap").inert=document.body.classList.contains("opening-visible");
    if(modalReturnFocus?.isConnected)modalReturnFocus.focus({preventScroll:true});
    appModal.setAttribute("aria-hidden", "true");
    if(modalBodyEl) modalBodyEl.innerHTML = "";
    if(modalActionsEl) modalActionsEl.innerHTML = "";
  }

  function openModal({title="Path Of Strength", text="-", bodyHTML="", actionsHTML=""} = {}){
    if(!appModal) return;
    if(!appModal.classList.contains("show"))modalReturnFocus=document.activeElement;
    if(modalTitleEl) modalTitleEl.textContent = title;
    if(modalTextEl) modalTextEl.innerHTML = text;
    if(modalBodyEl) modalBodyEl.innerHTML = bodyHTML || "";
    if(modalActionsEl) modalActionsEl.innerHTML = actionsHTML || "";
    appModal.classList.add("settings-view");
    appModal.querySelector(".modalCard").scrollTop=0;
    if(modalBodyEl)modalBodyEl.scrollTop=0;
    appModal.classList.add("show");
    appModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-visible");
    document.querySelector(".wrap").inert=true;
    const heading=appModal.querySelector(".modalTitle");heading.tabIndex=-1;heading.focus({preventScroll:true});
  }

  if(appModal){
    appModal.addEventListener("click", (e) => {
      if(e.target === appModal && appModal.dataset.locked !== "1") closeModal();
    });
  }

  document.addEventListener('keydown',e=>{
    if(!appModal?.classList.contains('show'))return;
    if(e.key==='Escape'&&appModal.dataset.locked!=='1'){e.preventDefault();closeModal();return;}
    if(e.key!=='Tab')return;
    const items=[...appModal.querySelectorAll('button,input,select,textarea,a[href],summary,[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);
    if(!items.length){e.preventDefault();return;}
    const first=items[0],last=items[items.length-1];
    if(e.shiftKey&&(document.activeElement===first||!items.includes(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!items.includes(document.activeElement))){e.preventDefault();first.focus();}
  });

  // --- Install prompt
  let deferredInstallPrompt = null;

  function isStandaloneApp(){
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function isIosLike(){
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function setInstallButtonVisible(show){
    if(!btnInstall) return;
    btnInstall.classList.toggle("show", !!show && !isStandaloneApp());
  }

  function setupInstallPrompt(){
    if(!btnInstall) return;
    setInstallButtonVisible(isIosLike());

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      setInstallButtonVisible(true);
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      setInstallButtonVisible(false);
    });

    btnInstall.addEventListener("click", async () => {
      if(isStandaloneApp()){
        setInstallButtonVisible(false);
        return;
      }

      if(deferredInstallPrompt){
        deferredInstallPrompt.prompt();
        try{ await deferredInstallPrompt.userChoice; }catch{}
        deferredInstallPrompt = null;
        setInstallButtonVisible(false);
        return;
      }

      openModal({
        title: "Install Path Of Strength 6.0",
        text: "Op iPhone/iPad: tik op Deel en kies daarna Zet op beginscherm.",
        actionsHTML: `<button id="btnInstallClose" class="btn primary">OK</button>`
      });
      document.getElementById("btnInstallClose").addEventListener("click", closeModal);
    });
  }

  const BENCHMARK_SKILLS = [
    { key:"swing", label:"One-arm Swing", max:20, detail:"10 + 10" },
    { key:"getup", label:"Get-Up", max:2, detail:"1 + 1" },
    { key:"frontSquat", label:"Double Front Squat", max:5, detail:"5" },
    { key:"press", label:"Military Press", max:10, detail:"5 + 5" },
    { key:"clean", label:"Double Clean", max:5, detail:"5" },
    { key:"snatchSkill", label:"Snatch", max:20, detail:"10 + 10" }
  ];
  // The Bell Test checks a heavier bell. These checks establish useful volume at the current bell first.
  function testSkills(style){
    const order=['getup','swing','press','frontSquat','clean','snatchSkill'];
    return order.map(key => {
      const skill=BENCHMARK_SKILLS.find(item=>item.key===key);
      if(style!=='capacity')return skill;
      if(skill.key === 'press') return {...skill,max:16,detail:'8 + 8'};
      if(['frontSquat','clean'].includes(skill.key)) return {...skill,max:8,detail:'8'};
      return skill;
    });
  }
  function pathName(style){return style==='capacity'?'Hypertrophy':'Strength';}
  function volumeTargets(style){
    const reps=style==='capacity'?10:5;
    return [
      {name:'Get-Up',sets:5,reps:1,detail:'5 sets of 1 left + 1 right'},
      {name:'Military Press',sets:3,reps,detail:`3 sets of at least ${reps} per side`},
      {name:'Double Front Squat',sets:3,reps,detail:`3 sets of at least ${reps} with two bells`},
      {name:'Double Clean',sets:3,reps,detail:`3 sets of at least ${reps} with two bells`},
      ...['One-Arm Swing','Snatch'].map(name=>({name,emom:true,detail:'6 consecutive EMOM minutes · 10+ reps each minute · alternate hands'}))
    ];
  }
  function finisherMeetsVolume(finisher,name,bell){
    if(finisher?.kind!=='ballistic-pull'||finisher.name!==name||finisher.status!=='completed'||
       finisher.loadKg!==bell||finisher.durationSeconds<360||!Array.isArray(finisher.setReps))return false;
    let streak=0;
    for(const reps of finisher.setReps.slice(0,Math.floor(finisher.durationSeconds/60))){
      streak=Number.isInteger(reps)&&reps>=10?streak+1:0;
      if(streak===6)return true;
    }
    return false;
  }
  let benchmarkUiTimer = null;

  function getCandidateBellKg(){
    const next=getCurrentBellKg()+4;
    return next<=92?next:null;
  }
  function benchmarkScore(skills){
    const total = BENCHMARK_SKILLS.reduce((sum, skill) => {
      const completed = Math.max(0, Math.min(skill.max, Number(skills?.[skill.key]) || 0));
      return sum + (completed / skill.max);
    }, 0);
    return Math.round((total / BENCHMARK_SKILLS.length) * 100);
  }

  function startBenchmarkCycle(reason="practice"){
    saveJSON(LS_BENCHMARK_CYCLE_KEY, { startedAt:Date.now(), reason });
    localStorage.removeItem(LS_BENCHMARK_NUDGE_KEY);
  }
  function startPostBenchmarkRest(){
    const resume = new Date();
    resume.setHours(0,0,0,0);
    resume.setDate(resume.getDate() + 1);
    localStorage.setItem(LS_BENCHMARK_REST_UNTIL_KEY, String(resume.getTime()));
  }
  function postBenchmarkRestUntil(){
    const timestamp = Number(localStorage.getItem(LS_BENCHMARK_REST_UNTIL_KEY));
    if(!Number.isFinite(timestamp) || timestamp <= Date.now()){
      localStorage.removeItem(LS_BENCHMARK_REST_UNTIL_KEY);
      return null;
    }
    return new Date(timestamp);
  }
  function ensureBenchmarkCycle(){
    let cycle = loadJSON(LS_BENCHMARK_CYCLE_KEY);
    if(!cycle || !Number.isFinite(Number(cycle.startedAt))){
      startBenchmarkCycle("v2-start");
      cycle = loadJSON(LS_BENCHMARK_CYCLE_KEY);
    }
    return cycle;
  }
  function benchmarkCycleSessions(){
    const cycle=ensureBenchmarkCycle(),dates=new Set(),seen=new Set(),now=Date.now();
    for(const r of readLogbook()){
      if(!['training','bell-test'].includes(r.kind)||!['kettlebell','barbell','bodyweight'].includes(r.modality||'kettlebell')||!Number.isFinite(r.completedAt)||r.completedAt<Number(cycle.startedAt)||r.completedAt>now||seen.has(r.id))continue;
      seen.add(r.id);const d=new Date(r.completedAt),fallback=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      dates.add(typeof r.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)?r.day:fallback);
    }
    return dates.size;
  }
  function bellTestVolumeStatus(){
    const cycle=ensureBenchmarkCycle(),bell=getCurrentBellKg(),now=Date.now();
    const records=readLogbook().filter(record=>record.kind==='training'&&(record.modality||'kettlebell')==='kettlebell'&&
      record.completedAt>=cycle.startedAt&&record.completedAt<=now);
    const checks=volumeTargets(getTrainingStyle()).map(check=>{
      const complete=records.some(record=>check.emom
        ? finisherMeetsVolume(record.finisher,check.name,bell)
        : (record.exercises||[]).some(ex=>ex.name===check.name&&progressWeight(record,ex)===bell&&
            Array.isArray(ex.setReps)&&ex.setReps.filter(n=>n>=check.reps).length>=check.sets));
      return {...check,complete};
    });
    return {bell,checks,complete:checks.every(check=>check.complete),completeCount:checks.filter(check=>check.complete).length};
  }
  function volumeCheckRows(status){return '<div class="modalList">'+status.checks.map(check=>'<div class="modalItem">'+(check.complete?'✓ ':'○ ')+'<strong>'+escapeHTML(check.name)+'</strong><br><span class="small">'+escapeHTML(check.detail)+(check.complete?' · recorded':'')+'</span></div>').join('')+'</div>';}
  function loadBenchmarkHistory(){
    const history = loadJSON(LS_BENCHMARK_HISTORY_KEY);
    return Array.isArray(history) ? history : [];
  }
  function saveBenchmarkHistory(history){
    saveJSON(LS_BENCHMARK_HISTORY_KEY, history.slice(-100));
  }
  function cancelBellTest(){
    if(benchmarkUiTimer) clearInterval(benchmarkUiTimer);
    benchmarkUiTimer = null;
    localStorage.removeItem(LS_BENCHMARK_DRAFT_KEY);
    if(appModal) appModal.dataset.locked = "0";
    closeModal();
    openPracticeModeSelector();
  }
  function openBellTestHistory(){
    const history = loadBenchmarkHistory().slice().reverse();
    const rows = history.length ? history.map(item => {
      const passedSkills = Number.isInteger(item.qualifiedSkills)?item.qualifiedSkills:BENCHMARK_SKILLS.filter(skill => Number(item.skills?.[skill.key]) >= skill.max).length;
      const date = new Date(item.date).toLocaleDateString();
      const score = Number.isFinite(Number(item.score)) ? Number(item.score) : Math.min(100, Number(item.snatchReps) || 0);
      const candidateBell = Number(item.candidateBellKg || item.bellKg);
      const delta = Number.isFinite(item.deltaFromPrevious) ? ` • ${item.deltaFromPrevious >= 0 ? "+" : ""}${item.deltaFromPrevious} points` : "";
      return `<div class="benchmarkHistoryItem">
        <strong>${escapeHTML(date)} • Candidate ${escapeHTML(candidateBell)} kg · ${pathName(item.trainingStyle)}</strong>
        <div class="small">Score ${score}% • Skills ${passedSkills}/6${item.roundsRequired?' · '+item.roundsRequired+' rounds required':''}${delta}</div>
        <div class="small">${item.mastered ? "Mastered ✓" : "Continue the practice"}</div>
      </div>`;
    }).join("") : `<p class="small">No Bell Tests saved yet.</p>`;
    openModal({
      title:"Bell Test history",
      text:"Every official attempt is kept, including partial progress.",
      bodyHTML:`<div class="benchmarkHistory">${rows}</div>`,
      actionsHTML:`<button id="btnHistoryBack" class="btn primary">Back</button>`
    });
    document.getElementById("btnHistoryBack").addEventListener("click", openPracticeModeSelector);
  }
  function openBellTestOverview(){
    if(getPracticeMode() !== "progression") return openPracticeModeSelector();
    const sessions = benchmarkCycleSessions();
    const volume = bellTestVolumeStatus();
    const remaining = Math.max(0, 28 - sessions);
    const completedToday=readLogbook().some(record=>record.day===todayKey()&&['training','bell-test'].includes(record.kind));
    const todayBusy = completedToday || !!postBenchmarkRestUntil();
    const eligible = sessions >= 28 && volume.complete && !todayBusy && getCandidateBellKg()!==null;
    const latest = loadBenchmarkHistory().slice(-1)[0];
    const currentBell = getCurrentBellKg();
    const candidateBell = getCandidateBellKg();
    openModal({
      title:"Bell Test",
      text: candidateBell===null ? "Your current bell is the highest testable step. Continue practices at this weight." : sessions < 28
        ? `The Bell Test becomes available after 28 completed strength-training days. ${remaining} more to go; maximum one per date.`
        : !volume.complete
          ? `Your training-day requirement is complete. Build the remaining full-range volume checks at ${currentBell} kg before testing the next bell.`
        : todayBusy
          ? "A completed practice is already recorded today. Return on your next available day."
          : `Test whether you own the next bell: ${candidateBell} kg.`,
      bodyHTML:`
        <div class="benchmarkHistoryItem" style="margin-top:12px;">
          <strong>${candidateBell===null?currentBell+' kg current bell':currentBell+' kg → '+candidateBell+' kg candidate'}</strong>
          <div class="small">${sessions} completed strength-training days in this cycle</div>
          <div class="small">Volume checks: ${volume.completeCount}/6 at ${currentBell} kg</div>
          ${latest ? `<div class="small">Last result: ${Number.isFinite(Number(latest.score)) ? Number(latest.score) : Math.min(100, Number(latest.snatchReps) || 0)}% at ${latest.candidateBellKg || latest.bellKg} kg</div>` : `<div class="small">No previous Bell Test.</div>`}
        </div>
        <h3 style="margin-top:16px;">Current-bell volume · ${pathName(getTrainingStyle())}</h3>
        ${volumeCheckRows(volume)}
        ${volume.complete ? '' : '<p class="small" style="margin-top:10px;">Meet each target once in a single practice at the current weight. The two EMOM checks use completed finishers with a recorded bell weight.</p>'}
        ${candidateBell===null?'':`<p class="small" style="margin-top:10px;">The test replaces an uncompleted practice today. Perform two or three rounds with the candidate bell. Pass by completing all six skills in any two rounds, using full talk-test recovery and no time limit. Double Clean and Double Front Squat require 2 × ${candidateBell} kg.</p>`}
      `,
      actionsHTML:`
        <button id="btnBeginBellTest" class="btn good"${eligible ? "" : " disabled"}>Start Bell Test</button>
        <button id="btnBellHistory" class="btn">History</button>
        <button id="btnBellBack" class="btn">Back</button>
      `
    });
    document.getElementById("btnBellHistory").addEventListener("click", openBellTestHistory);
    document.getElementById("btnBellBack").addEventListener("click", openPracticeModeSelector);
    if(eligible) document.getElementById("btnBeginBellTest").addEventListener("click", openBellTestReadiness);
  }
  function openBellTestReadiness(){
    const candidateBell = getCandidateBellKg();
    openModal({
      title:`Ready for ${candidateBell} kg?`,
      text:"The Candidate Bell Test replaces today's normal practice. Test only when recovered and pain-free.",
      bodyHTML:`<div class="benchmarkHistoryItem" style="margin-top:12px;">
        <strong>Before you begin</strong>
        <div class="small">Warm up normally. Use full talk-test recovery between skills. Stop for pain, dizziness, grinding reps, loss of control, or unsafe technique. Matching ${candidateBell} kg doubles are required.</div>
      </div>`,
      actionsHTML:`
        <button id="btnBellReady" class="btn good">I am ready</button>
        <button id="btnBellNotToday" class="btn">Not today</button>
      `
    });
    document.getElementById("btnBellReady").addEventListener("click", startBellTestSession);
    document.getElementById("btnBellNotToday").addEventListener("click", openPracticeModeSelector);
  }
  const BELL_TEST_ROUNDS=2;
  function bellTestState(active){
    const circuit=active.session.circuit,skills={},setsBySkill={},roundCounts={};
    const roundScores=[0,0,0],skillsPerRound=[0,0,0];
    for(const [index,item] of circuit.entries()){
      const raw=active.repEntries?.['circuit:'+index]||[];
      const reps=roundScores.map((_,i)=>Number.isInteger(raw[i])?raw[i]:null);
      const target=item.testMax;
      reps.forEach((n,i)=>{
        if(n===null)return;
        roundScores[i]+=Math.min(n,target)/target;
        if(n>=target)skillsPerRound[i]++;
      });
      skills[item.testKey]=Math.max(0,...reps);
      setsBySkill[item.testKey]=reps;
      roundCounts[item.testKey]=reps.filter(n=>n>=target).length;
    }
    const passedSkills=Object.values(roundCounts).filter(n=>n>=BELL_TEST_ROUNDS).length;
    const completeRounds=skillsPerRound.filter(n=>n===BENCHMARK_SKILLS.length).length;
    const [best,second]=roundScores.sort((a,b)=>b-a);
    const mastered=completeRounds>=BELL_TEST_ROUNDS;
    const score=Math.round(100*(best+second)/(BENCHMARK_SKILLS.length*BELL_TEST_ROUNDS));
    return {skills,setsBySkill,roundCounts,passedSkills,completeRounds,mastered,score:mastered?100:Math.min(99,score)};
  }
  function updateBellTestProgress(active){
    const state=bellTestState(active),summary=document.getElementById('bellTestProgress');
    if(summary)summary.textContent=state.completeRounds+' complete rounds · 2 required';
    (active.session?.circuit||[]).forEach((item,index)=>{const el=document.querySelector('[data-test-rounds="'+index+'"]');if(el)el.textContent=(state.roundCounts[item.testKey]||0)+' qualifying rounds';});
  }
  function startBellTestSession(){
    const existing=loadActive(),day=loadDayState();
    if(existing?.completionRecorded||getCandidateBellKg()===null)return openPracticeModeSelector();
    Object.values(timers).forEach(timer=>{try{timer?.pause?.();}catch{}});releaseWakeLock();clearActive();
    localStorage.removeItem(LS_DAY_KEY);localStorage.removeItem(PENDING_EXTRAS_KEY);
    const trainingStyle=getTrainingStyle(),candidateBellKg=getCandidateBellKg(),session={circuit:testSkills(trainingStyle).map(skill=>({exercise:skill.label,baseExercise:skill.label,testKey:skill.key,testMax:skill.max,testDetail:skill.detail,patternLabel:'Big Six Skill'}))};
    const active=sessionIdentity({day:todayKey(),phase:'BELL_TEST',mode:'BELL_TEST',modality:'kettlebell',trainingStyle,practiceMode:'progression',bellKg:candidateBellKg,currentBellKg:getCurrentBellKg(),candidateBellKg,session,setCounts:{},repCounts:{},repEntries:{},timers:{},...(validRecoveryRatings(existing?.recoveryRatings)?{recoveryRatings:{...existing.recoveryRatings}}:validRecoveryRatings(day?.recoveryRatings)?{recoveryRatings:{...day.recoveryRatings}}:{})});
    const opening=document.getElementById('practiceOpening');if(opening)opening.hidden=true;document.body.classList.remove('opening-visible');document.querySelector('.wrap').inert=false;
    saveActive(active);closeModal();boot();
  }
  function renderBellTestTraining(active){
    sessionIdentity(active);saveActive(active);
    const card=(item,index)=>{const image=exerciseImageSrc(item.exercise),state=bellTestState(active),rounds=state.roundCounts[item.testKey]||0;return '<div class="exercise"><div class="ex-left"><div class="ex-title">'+escapeHTML(item.exercise)+'<span class="pill big-six">Big Six</span></div><div class="ex-meta">'+escapeHTML(item.testDetail)+' valid reps per round · '+(DOUBLE_BELL_EXERCISES.has(item.exercise)?'2 × ':'')+active.candidateBellKg+' kg</div><span class="small" data-test-rounds="'+index+'">'+rounds+' qualifying rounds</span>'+setCounter(active,'circuit:'+index,item.exercise)+'</div>'+(image?'<button class="exercise-thumb-btn" data-ex-name="'+escapeHTML(item.exercise)+'" data-ex-img="'+image+'"><img class="exercise-thumb" src="'+image+'" alt="'+escapeHTML(item.exercise)+'"></button>':'')+'</div>';};
    leftCard.innerHTML='<p class="eyebrow">Candidate bell · '+active.candidateBellKg+' kg</p><h2>Big Six Skill Test · '+pathName(active.trainingStyle)+'</h2><p class="small">Complete all six skills in two rounds to pass. Round 3 is optional. Rest as long as needed and record only technically valid reps. Get-Up is 1 + 1 per set.</p><p id="bellTestProgress" class="small" aria-live="polite"></p><div style="display:grid;gap:10px">'+active.session.circuit.map(card).join('')+'</div><div class="session-actions"><button id="btnFinishBellTest" class="btn primary">Finish Bell Test</button><button id="btnCancelBellTestDay" class="btn">Cancel test</button></div>';
    leftCard.querySelectorAll('[data-ex-img]').forEach(button=>button.onclick=()=>openExercisePreview(button.dataset.exName,button.dataset.exImg));
    bindSetCounters(active.id);updateBellTestProgress(active);renderRightNone();setModePill('Bell Test');releaseWakeLock();
    document.getElementById('btnFinishBellTest').onclick=()=>confirmBellTestFinish(loadActive()||active);
    document.getElementById('btnCancelBellTestDay').onclick=()=>{clearActive();localStorage.removeItem(LS_DAY_KEY);boot();};
  }
  function confirmBellTestFinish(active){
    const state=bellTestState(active),text=state.mastered?'Two full rounds are recorded for every skill. Save this successful test?':'You completed '+state.completeRounds+' of the two required rounds. Save the attempt, or return to the test?';
    openModal({title:'Finish Bell Test?',text,actionsHTML:'<button id="keepBellTest" class="btn">Keep testing</button><button id="saveBellTest" class="btn primary">Save Bell Test</button>'});
    document.getElementById('keepBellTest').onclick=closeModal;
    document.getElementById('saveBellTest').onclick=()=>{closeModal();const current=loadActive();if(!current||current.id!==active.id)return;const state=bellTestState(current);finishBellTest({date:Date.now(),currentBellKg:current.currentBellKg,candidateBellKg:current.candidateBellKg,bellKg:current.candidateBellKg,skills:state.skills,setsBySkill:state.setsBySkill,roundCounts:state.roundCounts,passedSkills:state.passedSkills,completeRounds:state.completeRounds,score:state.score,stage:'complete',activeId:current.id});};
  }
  function openBellSkillsTest(){
    if(appModal) appModal.dataset.locked = "1";
    const rows = BENCHMARK_SKILLS.map(skill => `<label class="benchmarkRow">
      <span><strong>${skill.label}</strong><span class="small" style="display:block;">${skill.detail} valid reps</span></span>
      <input class="benchmarkInput" type="number" inputmode="numeric" min="0" max="${skill.max}" value="${skill.max}" data-benchmark-skill="${skill.key}" aria-label="Valid ${skill.label} repetitions">
    </label>`).join("");
    openModal({
      title:`Candidate Test • ${getCandidateBellKg()} kg`,
      text:`Use the candidate bell and 2 × ${getCandidateBellKg()} kg for the double skills. There is no clock; rest until you can pass the talk test. Enter only technically valid reps.`,
      bodyHTML:`<div class="benchmarkGrid">${rows}</div>`,
      actionsHTML:`
        <button id="btnSkillsComplete" class="btn good">Skills complete</button>
        <button id="btnCancelBellTest" class="btn danger">Cancel test</button>
      `
    });
    document.getElementById("btnSkillsComplete").addEventListener("click", () => {
      const skills = {};
      BENCHMARK_SKILLS.forEach(skill => {
        const input = document.querySelector(`[data-benchmark-skill="${skill.key}"]`);
        skills[skill.key] = Math.max(0, Math.min(skill.max, Math.round(Number(input?.value) || 0)));
      });
      const draft = {
        date:Date.now(),
        currentBellKg:getCurrentBellKg(),
        candidateBellKg:getCandidateBellKg(),
        bellKg:getCandidateBellKg(),
        skills,
        stage:"complete"
      };
      saveJSON(LS_BENCHMARK_DRAFT_KEY, draft);
      finishBellTest(draft);
    });
    document.getElementById("btnCancelBellTest").addEventListener("click", cancelBellTest);
  }
  function finishBellTest(draft){
    if(draft?.setsBySkill)return finishTwoRoundBellTest(draft);
    if(benchmarkUiTimer) clearInterval(benchmarkUiTimer);
    benchmarkUiTimer = null;
    const skillsPassed = BENCHMARK_SKILLS.every(skill => Number(draft.skills?.[skill.key]) >= skill.max);
    const mastered = skillsPassed;
    const score = benchmarkScore(draft.skills);
    const candidateBellKg = Number(draft.candidateBellKg || draft.bellKg || getCandidateBellKg());
    const currentBellKg = Number(draft.currentBellKg || getCurrentBellKg());
    const cycleSessions = benchmarkCycleSessions();
    const restartCycle = mastered || cycleSessions >= 56;
    const history = loadBenchmarkHistory();
    const sameCandidate = history.filter(item => Number(item.candidateBellKg || item.bellKg) === candidateBellKg);
    const previousSameBell = sameCandidate.slice(-1)[0];
    const previousScore = previousSameBell
      ? (Number.isFinite(Number(previousSameBell.score)) ? Number(previousSameBell.score) : Math.min(100, Number(previousSameBell.snatchReps) || 0))
      : null;
    const previousBest = sameCandidate.reduce((best,item) => {
      const itemScore = Number.isFinite(Number(item.score)) ? Number(item.score) : Math.min(100, Number(item.snatchReps) || 0);
      return Math.max(best, itemScore);
    }, 0);
    const record = {
      date:Date.now(),
      bellKg:candidateBellKg,
      currentBellKg,
      candidateBellKg,
      skills:draft.skills,
      score,
      mastered,
      deltaFromPrevious:previousScore === null ? null : score - previousScore,
      personalBest:score > previousBest
    };
    history.push(record);
    recordWidgetCompletion("training");
    saveBenchmarkHistory(history);
    localStorage.removeItem(LS_BENCHMARK_DRAFT_KEY);
    if(restartCycle) startBenchmarkCycle(mastered ? "bell-up" : "same-bell-renewal");
    else saveJSON(LS_BENCHMARK_CYCLE_KEY,{...ensureBenchmarkCycle(),lastFailedAtCount:cycleSessions});
    startPostBenchmarkRest();
    let nextBell = currentBellKg;
    if(mastered){
      localStorage.setItem("wotb_cycle_focus_v3", "strength");
      localStorage.removeItem("wotb_focus_pending_v3");
      nextBell = saveCurrentBellKg(candidateBellKg);
      saveBellLevel(getBellLevel() + 1);
    }
    localStorage.removeItem("wotb_focus_pending_v3");
    if(appModal) appModal.dataset.locked = "0";
    const passedCount = BENCHMARK_SKILLS.filter(skill => Number(record.skills?.[skill.key]) >= skill.max).length;
    const deltaText = Number.isFinite(record.deltaFromPrevious)
      ? `<p class="modalText" style="margin-top:8px;">Progress: <b>${record.deltaFromPrevious >= 0 ? "+" : ""}${record.deltaFromPrevious} points</b> versus your previous ${record.candidateBellKg} kg attempt.</p>` : "";
    openModal({
      title:mastered ? "Bell Mastered" : (record.personalBest ? "New personal best" : "Bell Test saved"),
      text:mastered ? `You completed all Six Skills with ${record.candidateBellKg} kg.` : "The result is information, not judgment. Return to the practice.",
      bodyHTML:`
        <div class="benchmarkHistoryItem" style="margin-top:12px;">
          <strong>Candidate ${record.candidateBellKg} kg • Skills ${passedCount}/6</strong>
          <div class="benchmarkScore" style="font-size:36px; margin-top:8px;">${record.score}%</div>
          <div class="small" style="text-align:center;">Each skill contributes equally.</div>
        </div>
        ${deltaText}
        ${mastered ? heaviestBellControl() : ""}
        <p class="modalText" style="margin-top:8px;">${mastered ? `Next bell unlocked: <b>${nextBell} kg</b>.` : restartCycle ? "A new practice cycle starts with your current bell. The next test unlocks after 28 strength-training days." : `Your cycle continues at ${cycleSessions} strength-training days with your current bell. Test reminders pause for 14 more strength-training days.`}</p>
      `,
      actionsHTML:`
        <button id="btnResultDone" class="btn good">Continue</button>
        <button id="btnResultHistory" class="btn">History</button>
      `
    });
    const done=document.getElementById("btnResultDone");if(done) done.onclick=()=>{closeModal();boot();};
    if(mastered) bindHeaviestBell();
    document.getElementById("btnResultHistory").addEventListener("click", openBellTestHistory);
  }
  function finishTwoRoundBellTest(draft){
    const active=loadActive(),candidateBellKg=Number(draft.candidateBellKg),currentBellKg=Number(draft.currentBellKg),trainingStyle=active?.trainingStyle||'strength',history=loadBenchmarkHistory(),sameCandidate=history.filter(item=>Number(item.candidateBellKg||item.bellKg)===candidateBellKg&&(item.trainingStyle||'strength')===trainingStyle),previous=sameCandidate.slice(-1)[0],previousScore=previous&&Number.isFinite(Number(previous.score))?Number(previous.score):null;
    const mastered=draft.completeRounds>=BELL_TEST_ROUNDS,cycleBefore=benchmarkCycleSessions(),cycleAfter=cycleBefore+1,restartCycle=mastered||cycleAfter>=56;
    const record={trainingStyle,completeRounds:draft.completeRounds,date:draft.date,bellKg:candidateBellKg,currentBellKg,candidateBellKg,skills:draft.skills,setsBySkill:draft.setsBySkill,roundCounts:draft.roundCounts,roundsRequired:BELL_TEST_ROUNDS,qualifiedSkills:draft.passedSkills,score:draft.score,mastered,deltaFromPrevious:previousScore===null?null:draft.score-previousScore,personalBest:draft.score>sameCandidate.reduce((best,item)=>Math.max(best,Number(item.score)||0),0)};
    history.push(record);saveBenchmarkHistory(history);
    if(active&&active.id===draft.activeId){
      const exercises=active.session.circuit.map((item,index)=>{const entries=(active.repEntries?.['circuit:'+index]||[]).filter(Number.isInteger);return {name:item.exercise,loadKg:candidateBellKg,bells:DOUBLE_BELL_EXERCISES.has(item.exercise)?2:1,sets:entries.length,reps:repTotal(entries),setReps:entries,prescription:BELL_TEST_ROUNDS+' rounds × '+item.testDetail};});
      const logs=readLogbook(),log={id:active.id,day:active.day,completedAt:record.date,kind:'bell-test',modality:'kettlebell',bellKg:candidateBellKg,currentBellKg,candidateBellKg,testDate:record.date,trainingStyle,completeRounds:draft.completeRounds,score:record.score,mastered,roundsRequired:BELL_TEST_ROUNDS,qualifiedSkills:record.qualifiedSkills,exercises,...(validRecoveryRatings(active.recoveryRatings)?{recoveryRatings:{...active.recoveryRatings}}:{})},index=logs.findIndex(item=>item.id===log.id);
      if(index<0)logs.push(log);else logs[index]=log;saveJSON(LOGBOOK_KEY,logs);
    }
    recordWidgetCompletion('training');localStorage.removeItem(LS_BENCHMARK_DRAFT_KEY);
    if(restartCycle)startBenchmarkCycle(mastered?'bell-up':'same-bell-renewal');else saveJSON(LS_BENCHMARK_CYCLE_KEY,{...ensureBenchmarkCycle(),lastFailedAtCount:cycleAfter});
    startPostBenchmarkRest();let nextBell=currentBellKg;
    if(mastered){nextBell=saveCurrentBellKg(candidateBellKg);saveBellLevel(getBellLevel()+1);}
    clearActive();if(appModal)appModal.dataset.locked='0';
    const comparison=Number.isFinite(record.deltaFromPrevious)&&record.deltaFromPrevious>0?'<p class="modalText" style="margin-top:8px;">More valid work than your previous '+candidateBellKg+' kg attempt.</p>':'';
    openModal({title:mastered?'Bell Mastered':'Bell Test saved',text:mastered?'You completed two full rounds of all Six Skills with '+candidateBellKg+' kg.':'The result is information, not judgment. Return to the practice.',bodyHTML:'<div class="benchmarkHistoryItem" style="margin-top:12px;"><strong>Candidate '+candidateBellKg+' kg · Skills '+record.qualifiedSkills+'/6</strong><div class="benchmarkScore" style="font-size:36px; margin-top:8px;">'+record.score+'%</div><div class="small" style="text-align:center;">'+draft.completeRounds+' complete rounds · 2 required.</div></div>'+comparison+(mastered?heaviestBellControl():'')+'<p class="modalText" style="margin-top:8px;">'+(mastered?'Next bell unlocked: <b>'+nextBell+' kg</b>.':restartCycle?'A new practice cycle starts with your current bell. The next test unlocks after 28 strength-training days.':'Your cycle continues at '+cycleAfter+' strength-training days with your current bell. Test reminders pause for 14 more strength-training days.')+'</p>',actionsHTML:'<button id="btnResultDone" class="btn good">Continue</button><button id="btnResultHistory" class="btn">History</button>'});
    document.getElementById('btnResultDone').onclick=()=>{closeModal();boot();};if(mastered)bindHeaviestBell();document.getElementById('btnResultHistory').onclick=openBellTestHistory;
  }
  // Stored separately from the training cycle; never changes training counts or test access.
  const HEAVIEST_BELL_KEY='pos_heaviest_bell_v1';
  function heaviestBellSelected(){return Number(localStorage.getItem(HEAVIEST_BELL_KEY))===getCurrentBellKg();}
  function heaviestBellControl(){return '<label class="settings-link settings-toggle"><span><strong>Heaviest available bell</strong><small>Keep training at this bell without Bell Test reminders.</small></span><input id="heaviestBell" type="checkbox" '+(heaviestBellSelected()?'checked':'')+' aria-label="This is my heaviest available bell"></label>';}
  function bindHeaviestBell(){const input=document.getElementById('heaviestBell');if(input)input.onchange=()=>{if(input.checked)localStorage.setItem(HEAVIEST_BELL_KEY,String(getCurrentBellKg()));else localStorage.removeItem(HEAVIEST_BELL_KEY);};}
  function maybeShowBellTestReminder(){
    if(heaviestBellSelected()||getCandidateBellKg()===null)return;
    if(!welcomeAccepted()||localStorage.getItem('pos_intro_seen_v1')!==WELCOME_VERSION)return;
    if(getPracticeMode() !== "progression") return;
    if(localStorage.getItem(LS_ONBOARDING_KEY) !== "1") return;
    if(loadActive()||openingDue()) return;
    if(appModal && appModal.classList.contains("show")) return;
    const sessions = benchmarkCycleSessions();
    if(sessions < 42) return;
    const volume=bellTestVolumeStatus();
    if(!volume.complete) return;
    const lastFailedAtCount=ensureBenchmarkCycle().lastFailedAtCount;
    if(Number.isInteger(lastFailedAtCount)&&sessions-lastFailedAtCount<14)return;
    const tier = sessions >= 56 ? "push" : "nudge";
    const marker = `strength-sessions:${todayKey()}:${tier}`;
    if(localStorage.getItem(LS_BENCHMARK_NUDGE_KEY) === marker) return;
    localStorage.setItem(LS_BENCHMARK_NUDGE_KEY, marker);
    openModal({
      title:tier === "push" ? "Your Bell Test is recommended" : "Your Bell Test is available",
      text:tier === "push"
        ? `You have completed ${sessions} strength-training days in this cycle. Test the ${getCandidateBellKg()} kg candidate when recovered, or postpone without penalty.`
        : `You have completed ${sessions} strength-training days in this cycle. You may test the ${getCandidateBellKg()} kg candidate when you feel ready.`,
      actionsHTML:`
        <button id="btnNudgeTest" class="btn good">View Bell Test</button>
        <button id="btnNudgeLater" class="btn">${tier === "push" ? "Postpone" : "Not now"}</button>
      `
    });
    document.getElementById("btnNudgeTest").addEventListener("click", openBellTestOverview);
    document.getElementById("btnNudgeLater").addEventListener("click", closeModal);
  }

  function resetProgressionCycle(){
    savePracticeMode("progression");
    saveProgressCount({ n: 0 });
    saveFullStreak({ n: 0 });
    startBenchmarkCycle("calibration");
    updateTrainPill();
  }

  function completeOnboarding(){
    localStorage.setItem(LS_ONBOARDING_KEY, "1");
  }

  function shouldShowFirstRunOnboarding(){
    return localStorage.getItem(LS_ONBOARDING_KEY) !== "1"
      && localStorage.getItem(LS_PRACTICE_MODE_KEY) === null
      && (loadTrainCount().n || 0) === 0
      && !loadDayState()
      && !loadActive();
  }

  function openFirstRunOnboarding(){
    openModal({title:"Path Of Strength", text:"A circuit with optional extra work when you feel ready.", actionsHTML:'<button id="btnOnboardProgression" class="btn primary">Start calibration</button>'});
    document.getElementById("btnOnboardProgression").onclick=()=>{savePracticeMode("progression");completeOnboarding();openStartCalibration();};
  }

  function completeStartCalibration(style, bellKg, attempts=[]){
    localStorage.removeItem("wotb_cycle_focus_v3");
    localStorage.removeItem("wotb_focus_pending_v3");
    resetProgressionCycle();
    const selectedKg = saveCurrentBellKg(bellKg);
    const history = loadJSON(LS_CALIBRATION_HISTORY_KEY);
    const records = Array.isArray(history) ? history : [];
    records.push({ date:Date.now(), selectedKg, style, attempts });
    saveJSON(LS_CALIBRATION_HISTORY_KEY, records.slice(-50));
    localStorage.setItem(LS_START_CALIBRATION_KEY, "1");
    closeModal();
    // Continue into the normal Recovery Gate. Progression uses 20 minutes, with extras on ready free days.
    boot();
  }

  function openStartCalibration(){
    openModal({
      title:'Start Calibration',
      text:'Confirm a starting bell you control for all six skills. This is one round, with full rest between exercises — not a timed circuit.',
      bodyHTML:'<label class="cal-weight">Starting bell (kg)<input id="calibrationBellKg" class="benchmarkInput" type="number" inputmode="numeric" min="4" max="92" step="2" required value="'+getCurrentBellKg()+'"></label><p id="calibrationDoubles" class="small"></p><p class="small">Warm up first. Check each skill only after completing every listed rep with control, on both sides where shown. If a skill is not ready, choose a lighter bell and reassess all six.</p><div class="cal-skills">'+BENCHMARK_SKILLS.map(skill=>'<label class="cal-skill"><input type="checkbox" data-cal-skill="'+skill.key+'"><span><strong>'+skill.label+'</strong><span class="small">'+skill.detail+' reps'+(['swing','getup','press','snatchSkill'].includes(skill.key)?' · left + right':' · two bells')+'</span></span></label>').join('')+'</div><p id="calibrationStatus" class="small" role="status" aria-live="polite"></p><p class="small">Path of Strength uses 3–5 reps for grinds and 5–10 for ballistics. Path of Hypertrophy uses 6–12 and 10–20. The Bell Test needs 28 completed strength-training days plus the six current-bell volume targets shown in Options → Bell Test. Reminders at 42 and 56 wait until both are complete. Zone 2 and recovery do not count.</p>',
      actionsHTML:'<button id="btnCalClose" class="btn">Cancel</button><button id="btnUseRecommendedCal" class="btn primary" disabled>Confirm starting bell</button>'
    });
    const weight=document.getElementById('calibrationBellKg'),button=document.getElementById('btnUseRecommendedCal');
    const inputs=Array.from(document.querySelectorAll('[data-cal-skill]'));
    const update=()=>{
      const valid=weight.checkValidity(),kg=Number(weight.value),passed=inputs.filter(input=>input.checked).length;
      document.getElementById('calibrationDoubles').textContent=valid?'Single skills: '+kg+' kg. Double Clean and Double Front Squat: 2 × '+kg+' kg.':'Enter a bell weight from 4 to 92 kg, in 2 kg steps.';
      document.getElementById('calibrationStatus').textContent=passed+'/6 skills confirmed'+(passed===6&&valid?' · Ready to use this bell.':'.');
      button.disabled=!valid||passed!==BENCHMARK_SKILLS.length;
      button.textContent=valid?'Use '+kg+' kg':'Confirm starting bell';
    };
    weight.oninput=()=>{inputs.forEach(input=>input.checked=false);update();};
    inputs.forEach(input=>input.onchange=update);
    button.onclick=()=>{
      if(!weight.checkValidity()||inputs.some(input=>!input.checked))return;
      const kg=Number(weight.value),skills=Object.fromEntries(BENCHMARK_SKILLS.map(skill=>[skill.key,skill.max]));
      completeStartCalibration('strength',kg,[{kg,skills,protocol:'six-skills'}]);
    };
    document.getElementById('btnCalClose').onclick=()=>{closeModal();boot();};
    update();
  }

  // -------------------------
  // Wakelock
  // -------------------------
  let wakeLock = null;
  function setWakeStatus(on){ if(wakeStatus) wakeStatus.innerHTML = `Wakelock: <strong>${on?"on":"off"}</strong>`; }
  async function requestWakeLock(){
    try{
      if(!('wakeLock' in navigator)) { setWakeStatus(false); return; }
      if(wakeLock) return;
      wakeLock = await navigator.wakeLock.request('screen');
      setWakeStatus(true);
      wakeLock.addEventListener('release', () => { wakeLock = null; setWakeStatus(false); });
    }catch{ wakeLock = null; setWakeStatus(false); }
  }
  async function releaseWakeLock(){
    try{ if(wakeLock){ await wakeLock.release(); wakeLock = null; } }
    finally{ setWakeStatus(false); }
  }

  // -------------------------
  // Beep
  // -------------------------
  // Synthesized bell tones: available offline, without downloads or audio files.
  let timerAudioContext=null;
  function prepareTimerAudio(){
    try{
      const AudioContext=window.AudioContext||window.webkitAudioContext;
      if(!AudioContext)return null;
      if(!timerAudioContext||timerAudioContext.state==='closed')timerAudioContext=new AudioContext();
      if(timerAudioContext.state==='suspended')timerAudioContext.resume().catch(()=>{});
      return timerAudioContext;
    }catch{return null;}
  }
  function scheduleBellTone(ctx,kind){
    const gong=kind==='gong',now=ctx.currentTime+0.015;
    // Frequency, peak gain, decay length. Close modes give the gong a gentle beat.
    const modes=kind==='countdown' ? [[880,.22,.12]] : gong?
      [[196,.23,7.5],[197.2,.035,6.5],[384.2,.13,6],[541,.075,4.5],[813,.04,3],[1186,.018,1.8]]:
      [[1320,.25,1.8],[2634,.085,1.25],[3696,.04,.85],[5530,.012,.4]];
    for(const [frequency,level,duration] of modes){
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      const attack=gong?0.025:0.006;
      osc.type='sine';osc.frequency.setValueAtTime(frequency,now);
      if(gong)osc.frequency.exponentialRampToValueAtTime(frequency*.998,now+duration);
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(level,now+attack);
      gain.gain.exponentialRampToValueAtTime(0.0001,now+duration);
      gain.gain.linearRampToValueAtTime(0,now+duration+.05);
      osc.connect(gain);gain.connect(ctx.destination);
      osc.onended=()=>{osc.disconnect();gain.disconnect();};
      osc.start(now);osc.stop(now+duration+.06);
    }
  }
  async function playTimerSound(kind){
    try{
      if(window.BellAudio && typeof BellAudio.play==='function'){BellAudio.play(kind);return;}
      const ctx=prepareTimerAudio();if(!ctx)return;
      if(ctx.state!=='running')await ctx.resume();
      scheduleBellTone(ctx,kind);
    }catch{}
  }

  function beep(times=3){
    try{
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      const now = ctx.currentTime;
      for(let i=0;i<times;i++){
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = i % 2 === 0 ? 880 : 1320;
        gain.gain.setValueAtTime(0.0001, now + i*0.28);
        gain.gain.exponentialRampToValueAtTime(0.85, now + i*0.28 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i*0.28 + 0.22);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + i*0.28);
        osc.stop(now + i*0.28 + 0.22);
      }
      setTimeout(() => ctx.close(), times * 280 + 500);
    }catch{}
  }

  // -------------------------
  // Timer helper
  // -------------------------
  function fmt(sec){ const m=Math.floor(sec/60); const s=sec%60; return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'); }

  function makeTimer(totalSeconds, onTick){
    return {
      total: totalSeconds,
      left: totalSeconds,
      running: false,
      _t: null,
      _endAt: null,
      _persistTick: onTick,
      _notify(){
        const f = this._onTick || onTick;
        f && f(this.left, this.total);
      },
      sync(){
        if(this.running && this._endAt){
          this.left = Math.max(0, Math.ceil((this._endAt - Date.now()) / 1000));
        }
        this._notify();
      },
      start(onDone){
        if(this.running) return;
        this.running = true;
        this._endAt = Date.now() + (Math.max(0, this.left) * 1000);
        const tick = () => {
          if(!this.running) return;
          this.left = Math.max(0, Math.ceil((this._endAt - Date.now()) / 1000));
          this._notify();
          if(this.left <= 0){
            this.running=false; this._t=null;
            try{ onDone && onDone(); }catch{}
            return;
          }
          const nextDelay = Math.max(250, Math.min(1000, this._endAt - Date.now() - ((this.left - 1) * 1000)));
          this._t = setTimeout(tick, nextDelay);
        };
        tick();
      },
      pause(){ this.sync(); this.running=false; this._endAt=null; if(this._t) clearTimeout(this._t); this._t=null; },
      reset(){ this.pause(); this.left=this.total; this._notify(); },
      setTotal(totalSeconds){ this.pause(); this.total=totalSeconds; this.left=totalSeconds; this._notify(); },
    };
  }

  // -------------------------
  // Memory model for generation
  // -------------------------
  function defaultMemory(){
    const mem = {
      lastCarry:null,
      nextExtraType:"core",
      lastExtraByType:{ core:null, hypertrophy:null },
      extraBags:{ core:[], hypertrophy:[] },
      patterns:{}
    };
    for(const p of Object.keys(LIB)){
      mem.patterns[p] = { lastSubcat:null, lastExerciseBySubcat:{}, subcatBag:[], exerciseBags:{} };
      for(const sc of Object.keys(LIB[p].subcats)){
        mem.patterns[p].lastExerciseBySubcat[sc] = null;
        mem.patterns[p].exerciseBags[sc] = [];
      }
    }
    return mem;
  }
  function loadMemory(){
    const parsed = loadJSON(LS_MEM_KEY);
    if(!parsed) return defaultMemory();
    const mem = defaultMemory();
    try{
      if(parsed.lastCarry) mem.lastCarry = parsed.lastCarry;
      if(parsed.nextExtraType === "core" || parsed.nextExtraType === "hypertrophy"){
        mem.nextExtraType = parsed.nextExtraType;
      }
      for(const type of Object.keys(EXTRA_POOLS)){
        const pool = getExtraPool(type);
        if(parsed.lastExtraByType && pool.includes(parsed.lastExtraByType[type])){
          mem.lastExtraByType[type] = parsed.lastExtraByType[type];
        }
        if(parsed.extraBags && Array.isArray(parsed.extraBags[type])){
          mem.extraBags[type] = parsed.extraBags[type].filter(ex => pool.includes(ex));
        }
      }
      if(parsed.patterns){
        for(const p of Object.keys(LIB)){
          if(parsed.patterns[p]){
            mem.patterns[p].lastSubcat = parsed.patterns[p].lastSubcat ?? null;
            if(Array.isArray(parsed.patterns[p].subcatBag)){
              mem.patterns[p].subcatBag = parsed.patterns[p].subcatBag.filter(sc => Object.prototype.hasOwnProperty.call(LIB[p].subcats, sc));
            }
            if(parsed.patterns[p].lastExerciseBySubcat){
              for(const sc of Object.keys(LIB[p].subcats)){
                mem.patterns[p].lastExerciseBySubcat[sc] = parsed.patterns[p].lastExerciseBySubcat[sc] ?? null;
              }
            }
            if(parsed.patterns[p].exerciseBags){
              for(const sc of Object.keys(LIB[p].subcats)){
                const bag = parsed.patterns[p].exerciseBags[sc];
                if(Array.isArray(bag)){
                  mem.patterns[p].exerciseBags[sc] = bag.filter(ex => LIB[p].subcats[sc].exercises.includes(ex));
                }
              }
            }
          }
        }
      }
    }catch{}
    return mem;
  }
  function saveMemory(mem){ saveJSON(LS_MEM_KEY, mem); }

  // Random helpers
  function randInt(n){ return Math.floor(Math.random()*n); }
  function choice(arr){ return arr[randInt(arr.length)]; }
  function weightedChoice(items, weights){
    if(!items.length) return null;
    const total = items.reduce((sum, item) => sum + Math.max(0, Number(weights[item]) || 0), 0);
    if(total <= 0) return choice(items);
    let roll = Math.random() * total;
    for(const item of items){
      roll -= Math.max(0, Number(weights[item]) || 0);
      if(roll < 0) return item;
    }
    return items[items.length - 1];
  }
  function progressionWeights(patternKey, subcatKey){
    const key = `${patternKey}:${subcatKey}`;
    const maps = {
      "squat:symmetric": { "Double Front Squat":40, "Goblet Squat":30, "Hack Squat":30 },
      "hinge:symmetric": { "Double Clean":40, "Double Deadlift":30, "Double Hip Thrust":30 },
      "push:vertical": { "Military Press":40, "Half-Kneeling Press":30, "Top-Down Press":30 },
    };
    return maps[key] || null;
  }
  const BIG_SIX = new Set(["Swing","Get-Up","Military Press","Double Clean","Double Front Squat","Snatch"]);
  function isBigSixExercise(name){ const exercise=String(name || ""); return BIG_SIX.has(exercise==="One-Arm Swing" || exercise==="Two-Arm Swing" ? "Swing" : exercise); }
  const ROOT_LIFTS = [
    {name:"Military Press",patternKey:"push",subcatKey:"vertical"},
    {name:"Double Front Squat",patternKey:"squat",subcatKey:"symmetric"},
    {name:"Double Clean",patternKey:"hinge",subcatKey:"symmetric"}
  ];
  function completedKettlebellRecords(){
    return readLogbook().filter(record=>record.kind==='training'&&(record.modality||'kettlebell')==='kettlebell'&&Number.isFinite(record.completedAt)).sort((a,b)=>b.completedAt-a.completedAt);
  }
  function recordedMainNames(record){return new Set((record?.exercises||[]).filter(ex=>!ex.optional).map(ex=>ex.name));}
  function rootGap(name,records=completedKettlebellRecords()){
    const index=records.findIndex(record=>recordedMainNames(record).has(name));
    return index<0?Infinity:index;
  }
  function rootPriority(patterns){
    const records=completedKettlebellRecords(),last=recordedMainNames(records[0]);
    const due=ROOT_LIFTS.filter(root=>patterns.includes(root.patternKey)&&!last.has(root.name)).map(root=>({...root,gap:rootGap(root.name,records)})).filter(root=>root.gap>=4);
    if(!due.length)return null;
    const greatest=Math.max(...due.map(root=>root.gap));
    return choice(due.filter(root=>root.gap===greatest));
  }
  function getUpDue(){return rootGap('Get-Up')>=2;}
  function shuffle(arr){
    const a = arr.slice();
    for(let i=a.length-1;i>0;i--){
      const j = randInt(i+1);
      [a[i],a[j]] = [a[j],a[i]];
    }
    return a;
  }

  // -------------------------
  // Path Of Strength - Lesson of the Day (Shuffle Bag)
  // -------------------------
  const LS_LESSON_KEY = "cw_lessons_bag_v4";

  const LESSONS = [
  "<strong>The Quiet Work</strong><br>Most of what makes you strong will never look remarkable.<br><br>It happens in ordinary mornings, familiar movements, and sessions that leave no story worth telling. A single practice changes little. A hundred change the person who returns for the next.<br><br>Do not wait for training to feel extraordinary. Learn to respect the work that does not ask for applause.<br><br><em>The path is built on ordinary days.</em>",
  "<strong>What You Are Building</strong><br>Every choice places another stone in a house you will one day inhabit.<br><br>Some stones are laid when you train. Others are laid when you rest, listen, keep a promise, or walk away from something that does not matter.<br><br>You may not see the shape of the whole building yet. That does not make today&#x27;s work insignificant.<br><br><em>Build a life you would want to live inside.</em>",
  "<strong>The Small Promise</strong><br>Grand intentions are easy to admire. Small promises are harder to keep.<br><br>Five thoughtful minutes can reveal more about your direction than an impressive plan you never begin. The smallest action is not beneath you if it carries you toward the person you want to become.<br><br>Let the promise be simple enough to honour on an ordinary day.<br><br><em>Keep the small promise. Then keep another.</em>",
  "<strong>The Step Beneath You</strong><br>A distant summit can guide your direction, but it cannot tell you where to place your foot.<br><br>Look too far ahead and the path becomes a burden of imagined miles. Look only at the next step and you may forget why you began.<br><br>Keep the summit in sight. Give the ground beneath you your full attention.<br><br><em>Direction belongs to the horizon. Action belongs to today.</em>",
  "<strong>Nothing to Prove</strong><br>Not every difficult day is a verdict.<br><br>A missed repetition is information. A slow session is information. Even an unexpected success is only a glimpse of what you can do today.<br><br>When you stop asking every experience to prove your worth, you become free to learn from it.<br><br><em>Practice is a place to learn, not a court in which to be judged.</em>",
  "<strong>Beyond the Numbers</strong><br>A number can describe a performance. It cannot describe a person.<br><br>Weights rise and fall. Speed changes. Seasons ask different things of us. If your identity depends on a result, every difficult day threatens more than your training.<br><br>Be proud of what you achieve, but let your character rest on deeper ground.<br><br><em>You are more than the weight you lift.</em>",
  "<strong>The Thirst for More</strong><br>There is always another bell, another milestone, another mountain beyond the one you have climbed.<br><br>Ambition can give a journey direction. But when every achievement immediately becomes insufficient, no arrival brings peace.<br><br>Learn to pursue more without treating what you already have as less.<br><br><em>Let progress enrich your life, not consume it.</em>",
  "<strong>Guard the Inner Weather</strong><br>A mind can turn a passing cloud into a permanent season.<br><br>Notice what you repeatedly feed your attention: doubt, resentment, comparison, or possibility. You cannot command every thought to disappear, but you can choose which ones deserve a place at your table.<br><br>Protect your attention as carefully as you protect your training time.<br><br><em>Not every thought deserves to lead you.</em>",
  "<strong>Gather the Good</strong><br>At the end of a difficult day, the mind often remembers the one thing that went wrong.<br><br>But perhaps you showed up. Perhaps you moved with greater control. Perhaps you listened when your body asked for less.<br><br>Notice these things without pretending the day was perfect. Learn from the mistake, and do not overlook the good.<br><br><em>What you notice becomes part of the story you carry.</em>",
  "<strong>Beneath the Surface</strong><br>People see the lift. They do not see the quiet repetitions that made it possible.<br><br>A moment of strength may appear sudden, but its roots often reach back through months of unremarkable practice.<br><br>Do not arrange your training around being seen at your best. Arrange it around becoming capable when nobody is watching.<br><br><em>The visible moment belongs to the invisible work.</em>",
  "<strong>Your Own Ground</strong><br>Another person&#x27;s path may look smoother from where you stand.<br><br>You see their summit, not every turn that led there. Comparing your unfinished journey with someone else&#x27;s highlight is a poor way to choose your direction.<br><br>Learn from others without abandoning your own ground.<br><br><em>Water the roots beneath your feet.</em>",
  "<strong>The Difficult Ascent</strong><br>A rough trail asks questions a level road never will.<br><br>It asks you to adjust your footing, find another route, and continue without the comfort of certainty. Difficulty does not automatically make you wiser, but your response to it can.<br><br>When the path changes, look for what it teaches rather than only what it takes away.<br><br><em>An obstacle can become part of your strength.</em>",
  "<strong>The Words You Carry</strong><br>The words you speak to yourself become the atmosphere in which you practise.<br><br>&#x27;I cannot do this&#x27; closes a door. &#x27;I cannot do this yet&#x27; leaves it unlocked. Neither sentence changes the weight in your hand, but one gives you room to learn.<br><br>Speak with honesty, and leave room for possibility.<br><br><em>Use words that help you take the next step.</em>",
  "<strong>A Practised Mind</strong><br>Calm is not something you borrow for five minutes before a difficult effort.<br><br>It grows through small decisions: returning your attention, questioning a harsh assumption, choosing patience when irritation would be easier.<br><br>The mind learns through repetition, just as the body does.<br><br><em>Practise the way you wish to meet difficulty.</em>",
  "<strong>The Long Plateau</strong><br>Sometimes the path seems flat for so long that you wonder whether you are moving at all.<br><br>But adaptation is rarely visible on demand. Skill becomes quieter. A familiar weight becomes steadier. The next step arrives without announcing itself.<br><br>A plateau is not proof that the journey has ended. It is a reason to observe carefully and continue wisely.<br><br><em>Not all growth announces itself.</em>",
  "<strong>Every Detail Matters</strong><br>A strong movement is not made by effort alone.<br><br>Breath, position, balance, timing, attention, and intention meet in a single moment. None must be perfect, but each deserves care.<br><br>Small details are not distractions from the larger goal. They are the means through which the goal becomes possible.<br><br><em>Bring your whole attention to the work in front of you.</em>",
  "<strong>Roots Before Branches</strong><br>A tree may appear unchanged while its roots reach deeper into the earth.<br><br>So it is with training. Some seasons build the foundations that allow a later season to flourish. You cannot always measure those foundations by looking at the branches.<br><br>Do not rush to display growth before you have learned to support it.<br><br><em>Give the roots time.</em>",
  "<strong>The Familiar Resistance</strong><br>Some days you will feel too tired, too busy, or too doubtful to begin.<br><br>Sometimes that is a signal to recover. Sometimes it is ordinary resistance to doing something worthwhile. Wisdom lies in learning the difference, not in ignoring every feeling.<br><br>Ask what the moment truly requires, then respond deliberately.<br><br><em>Discipline is thoughtful action, not blind force.</em>",
  "<strong>Where You Stand</strong><br>Your body can be in one place while your mind lives an hour ahead.<br><br>The next appointment, the unfinished task, the imagined result: each can pull you away from the moment that is actually yours.<br><br>Feel the ground. Set your breath. Do what this moment asks. Then move on.<br><br><em>Be where your feet are.</em>",
  "<strong>A Compass Beyond the Summit</strong><br>A goal tells you what you hope to reach. A purpose tells you why you are travelling.<br><br>You may miss a target because life changes, time is short, or your body needs rest. Your purpose can remain intact: to be capable, dependable, curious, and present.<br><br>Use goals as landmarks, not as the definition of the journey.<br><br><em>Follow a direction worth keeping when the destination changes.</em>",
  "<strong>Release the Outcome</strong><br>You can choose your preparation. You cannot command every result.<br><br>The harder you grip a future outcome, the less space you leave for the work of the present. Set your intention, do what you can, and allow the result to tell you what to learn next.<br><br>Let go of the demand that every effort must reward you immediately.<br><br><em>Commit to the work. Release the verdict.</em>",
  "<strong>Begin Again</strong><br>A setback does not erase the road already travelled.<br><br>There will be missed sessions, disappointing tests, injuries, interruptions, and choices you wish you had made differently. None has to become your final chapter.<br><br>Take responsibility for the next step without turning yesterday into a permanent identity.<br><br><em>The path remains open to those willing to return.</em>",
  "<strong>What Is Yours to Choose</strong><br>A result may depend on weather, timing, other people, and circumstances beyond your reach.<br><br>Your effort, attention, honesty, and response are closer to home. Put your energy where it can become action.<br><br>This does not mean the outcome is unimportant. It means your peace need not depend entirely upon it.<br><br><em>Own your choices. Do not try to own the world.</em>",
  "<strong>In the Storm</strong><br>When circumstances change suddenly, the old plan may no longer fit.<br><br>First see what is true. Then ask what remains possible. Perhaps the step is smaller now. Perhaps the route bends away from the summit for a while.<br><br>Adaptation is not surrender. It is how you keep moving through a world that does not promise clear skies.<br><br><em>Find the next useful action.</em>",
  "<strong>A Steady Compass</strong><br>Feelings are visitors. Some are welcome; others arrive uninvited.<br><br>Listen to them, but do not ask them alone to decide the direction of your life. Choose a few principles you believe in, then let them guide you when enthusiasm fades or frustration rises.<br><br>The point is not to feel the same every day. It is to remain recognisably yourself.<br><br><em>Let principles guide what moods cannot.</em>",
  "<strong>Strength Has a Volume Knob</strong><br>Not every moment requires your highest intensity.<br><br>Sometimes strength is an explosive effort. Sometimes it is a steady breath, a measured pace, or the restraint to stop before you have spent everything.<br><br>Learn to turn your effort up when the moment asks for power and down when it asks for patience.<br><br><em>Control is knowing how much strength to use.</em>",
  "<strong>Walk Without an Audience</strong><br>The imagined opinions of others can become invisible walls.<br><br>They may keep you from trying, changing direction, or choosing a quieter life than someone else expects. Listen to good counsel, but do not give strangers the authority to define your path.<br><br>And allow others the same freedom to walk theirs.<br><br><em>Live by conviction, not by an imaginary crowd.</em>",
  "<strong>Become Through Practice</strong><br>An identity is not made real by naming it once.<br><br>It takes shape in repeated actions: the care you bring, the commitments you honour, the way you respond when no one would notice an easier choice.<br><br>You do not need to become a different person overnight. Become a little more like the person you intend to be today.<br><br><em>Becoming is something you practise.</em>",
  "<strong>More Than One Answer</strong><br>A tree does not endure the wind by becoming rigid. It grows roots deep enough to hold and branches flexible enough to move.<br><br>Strength deserves the same breadth. Push, pull, squat, hinge, carry, climb, rise, brace, and adapt. Learn the fundamentals deeply, but do not mistake a single perfect movement for a complete body.<br><br>Life will not always ask its questions in the order you practised them.<br><br><em>Build a body with more than one answer.</em>",
  "<strong>Walk the Path</strong><br>A new road looks promising because you have not yet met its difficult miles.<br><br>There will always be another programme, another method, another cleaner way to begin. But a path only becomes yours through the time you spend walking it.<br><br>Choose a structure that makes progress possible and a rhythm that makes returning possible. Then allow repetition to do its quiet work.<br><br><em>Stop redesigning the road. Practice it.</em>",
  "<strong>Strength for Life</strong><br>The purpose of strength is not to keep you in the place where you built it.<br><br>It is to help you lift a child, climb a hill, ride a trail, carry what matters, and still have energy for the people waiting at home.<br><br>Train with intention. Recover without guilt. Let strength enlarge your life rather than compete with it.<br><br><em>Build strength for the life you want to live.</em>"
];

  function loadLessonBag(){
    try{
      const saved = localStorage.getItem(LS_LESSON_KEY);
      if(saved){
        const parsed = JSON.parse(saved);
        if(Array.isArray(parsed)){const valid=[...new Set(parsed.filter(value=>LESSONS.includes(value)))];if(valid.length)return valid;}
      }
    }catch{}
    const fresh = shuffle(LESSONS);
    localStorage.setItem(LS_LESSON_KEY, JSON.stringify(fresh));
    return fresh;
  }

  function drawLesson(){
    let bag = loadLessonBag();
    const lesson = bag.shift();
    if(bag.length === 0){
      bag = shuffle(LESSONS);
    }
    localStorage.setItem(LS_LESSON_KEY, JSON.stringify(bag));
    return lesson;
  }
  function refillSubcategoryBag(patternKey, mem){
    const settings = loadExerciseSettings();
    const subcats = Object.keys(LIB[patternKey].subcats).filter(sc => availableFrom(LIB[patternKey].subcats[sc].exercises, settings).length);
    if(!subcats.length){
      subcats.push(...Object.keys(LIB[patternKey].subcats));
    }
    const last = mem.patterns[patternKey].lastSubcat;
    let bag = shuffle(subcats);

    if(last && bag.length > 1 && bag[0] === last){
      const swapIdx = bag.findIndex(sc => sc !== last);
      if(swapIdx > 0){
        [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
    }

    mem.patterns[patternKey].subcatBag = bag;
  }

  function pickSubcategory(patternKey, mem){
    const patternMem = mem.patterns[patternKey];
    const settings = loadExerciseSettings();
    let subcats = Object.keys(LIB[patternKey].subcats).filter(sc => availableFrom(LIB[patternKey].subcats[sc].exercises, settings).length);
    if(!subcats.length) subcats = Object.keys(LIB[patternKey].subcats);
    if(!patternMem.subcatBag || !patternMem.subcatBag.length){
      refillSubcategoryBag(patternKey, mem);
    }

    let bag = patternMem.subcatBag.filter(sc => subcats.includes(sc));
    const last = patternMem.lastSubcat;

    if(!bag.length){
      refillSubcategoryBag(patternKey, mem);
      bag = patternMem.subcatBag;
    }

    if(last && bag.length > 1 && bag[0] === last){
      const swapIdx = bag.findIndex(sc => sc !== last);
      if(swapIdx > 0){
        [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
    }

    let picked = bag.shift();

    if(last && picked === last){
      const fallback = subcats.find(sc => sc !== last);
      if(fallback){
        picked = fallback;
        const idx = bag.indexOf(fallback);
        if(idx >= 0) bag.splice(idx, 1);
      }
    }

    patternMem.subcatBag = bag;
    return picked;
  }

  function refillExerciseBag(patternKey, subcatKey, mem){
    const settings = loadExerciseSettings();
    let exList = availableFrom(LIB[patternKey].subcats[subcatKey].exercises, settings);
    if(!exList.length){
      exList = LIB[patternKey].subcats[subcatKey].exercises.slice();
    }
    const lastEx = mem.patterns[patternKey].lastExerciseBySubcat[subcatKey];
    let bag = shuffle(exList);

    if(lastEx && bag.length > 1 && bag[0] === lastEx){
      const swapIdx = bag.findIndex(x => x !== lastEx);
      if(swapIdx > 0){
        [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
    }

    mem.patterns[patternKey].exerciseBags[subcatKey] = bag;
  }

  function pickExercise(patternKey, subcatKey, mem, excluded=[]){
    const patternMem = mem.patterns[patternKey];
    const settings = loadExerciseSettings();
    let exList = availableFrom(LIB[patternKey].subcats[subcatKey].exercises, settings);
    if(!exList.length){
      exList = LIB[patternKey].subcats[subcatKey].exercises.slice();
    }
    const permitted=exList.filter(ex=>!excluded.includes(ex));
    if(permitted.length)exList=permitted;
    const weights = getPracticeMode() === "progression" ? progressionWeights(patternKey, subcatKey) : null;
    if(weights){
      return weightedChoice(exList, weights);
    }
    if(!patternMem.exerciseBags[subcatKey] || !patternMem.exerciseBags[subcatKey].length){
      refillExerciseBag(patternKey, subcatKey, mem);
    }

    let bag = patternMem.exerciseBags[subcatKey].filter(ex => exList.includes(ex));
    const lastEx = patternMem.lastExerciseBySubcat[subcatKey];

    if(!bag.length){
      refillExerciseBag(patternKey, subcatKey, mem);
      bag = patternMem.exerciseBags[subcatKey];
    }

    if(lastEx && bag.length > 1 && bag[0] === lastEx){
      const swapIdx = bag.findIndex(x => x !== lastEx);
      if(swapIdx > 0){
        [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
    }

    let picked = bag.shift();

    if(lastEx && picked === lastEx){
      const fallback = exList.find(x => x !== lastEx);
      if(fallback){
        picked = fallback;
        const idx = bag.indexOf(fallback);
        if(idx >= 0) bag.splice(idx, 1);
      }
    }

    patternMem.exerciseBags[subcatKey] = bag;
    return picked;
  }

  function refillExtraBag(type, mem){
    const settings = loadExerciseSettings();
    const fullPool = getExtraPool(type);
    const available = availableFrom(fullPool, settings);
    const pool = available.length ? available : fullPool;
    const last = mem.lastExtraByType[type];
    let bag = shuffle(pool);

    if(last && bag.length > 1 && bag[0] === last){
      const swapIdx = bag.findIndex(ex => ex !== last);
      if(swapIdx > 0){
        [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
    }

    mem.extraBags[type] = bag;
  }

  function pickExtra(type, mem){
    const settings = loadExerciseSettings();
    const fullPool = getExtraPool(type);
    const available = availableFrom(fullPool, settings);
    const pool = available.length ? available : fullPool;
    if(!mem.extraBags[type] || !mem.extraBags[type].length){
      refillExtraBag(type, mem);
    }

    let bag = mem.extraBags[type].filter(ex => pool.includes(ex));
    const last = mem.lastExtraByType[type];

    if(!bag.length){
      refillExtraBag(type, mem);
      bag = mem.extraBags[type];
    }

    if(last && bag.length > 1 && bag[0] === last){
      const swapIdx = bag.findIndex(ex => ex !== last);
      if(swapIdx > 0){
        [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
    }

    const picked = bag.shift();
    mem.extraBags[type] = bag;
    mem.lastExtraByType[type] = picked;
    return picked;
  }

  function ladderFor(item, mode){
    const ex = (item.baseExercise || item.exercise || "").toLowerCase();
    const isDouble = ex.includes("double");
    const isBallistic = (item.subcatKey === "ballistic");

    let ladder = "2-3-5";
    if(isBallistic && isDouble) ladder = "4-6-10";
    else if(isBallistic) ladder = "5-10-15";

    if(mode === "MINI"){
      if(ladder === "2-3-5") return "2-3-4";
      if(ladder === "5-10-15") return "5-7-8";
      if(ladder === "4-6-10") return "2-4-6";
    }
    return ladder;
  }

  function applyKettlebellOnlyReplacement(subcatKey, exercise){
    if(!getKettlebellOnly() || subcatKey !== "vertical") return exercise;
    if(exercise === "Chin-up") return "Kettlebell Pull over";
    if(exercise === "Pull-up") return "Kettlebell Halo";
    if(exercise === "False-Grip Pull-up") return "Tall Kneeling Halo";
    return exercise;
  }

  const KB_PATTERN_CYCLE_KEY='pos_kb_pattern_cycle_v1';
  const KB_PATTERN_CYCLE=[['push','pull','squat'],['pull','squat','hinge'],['squat','hinge','push'],['hinge','push','pull']];
  function recordedPatternStep(record){
    if(Number.isInteger(record.kbCycleStep)&&record.kbCycleStep>=0&&record.kbCycleStep<4)return record.kbCycleStep;
    const exercises=(record.exercises||[]).filter(e=>!e.optional);if(exercises.length!==3)return null;
    const patterns=exercises.map(e=>Object.keys(LIB).filter(p=>Object.values(LIB[p].subcats).some(sc=>sc.exercises.includes(e.name))));
    if(patterns.some(p=>p.length!==1))return null;
    const step=KB_PATTERN_CYCLE.findIndex(c=>c.every((p,i)=>p===patterns[i][0]));return step<0?null:step;
  }
  function loadPatternCycle(){
    const state=loadJSON(KB_PATTERN_CYCLE_KEY);
    const last=readLogbook().filter(r=>r.kind==='training'&&(!r.modality||r.modality==='kettlebell')).sort((a,b)=>b.completedAt-a.completedAt)[0];
    const step=last?recordedPatternStep(last):null;
    if(step!==null){const restored={next:(step+1)%4,lastSessionId:last.id};if(state?.next!==restored.next||state?.lastSessionId!==restored.lastSessionId)saveJSON(KB_PATTERN_CYCLE_KEY,restored);return restored;}
    return state&&Number.isInteger(state.next)&&state.next>=0&&state.next<4?state:{next:0};
  }
  function advancePatternCycle(active){
    if(!['FULL','MINI'].includes(active.mode)||(active.modality&&active.modality!=='kettlebell'))return;
    const step=active.session?.kbCycleStep;
    if(!Number.isInteger(step)||step<0||step>3)return;
    const state=loadPatternCycle();if(state.lastSessionId===active.id)return;
    saveJSON(KB_PATTERN_CYCLE_KEY,{next:(step+1)%4,lastSessionId:active.id});
  }
  function generateSession(mode = "MINI"){
    const kbCycleStep=loadPatternCycle().next;
    const patterns=KB_PATTERN_CYCLE[kbCycleStep];
    const mem = loadMemory();
    const exerciseSettings = loadExerciseSettings();
    const picks = [];
    const priority=rootPriority(patterns);
    const lastMainRoots=[...recordedMainNames(completedKettlebellRecords()[0])].filter(name=>ROOT_LIFTS.some(root=>root.name===name));
    for(const patternKey of patterns){
      const forced=priority&&priority.patternKey===patternKey?priority:null;
      const subcatKey = forced?forced.subcatKey:pickSubcategory(patternKey, mem);
      const rawEx = forced?forced.name:pickExercise(patternKey, subcatKey, mem,lastMainRoots);
      const baseEx = patternKey === "pull" ? applyKettlebellOnlyReplacement(subcatKey, rawEx) : rawEx;
      const ex = customExerciseName(baseEx, exerciseSettings);
      picks.push({
        patternKey,
        patternLabel: LIB[patternKey].label,
        subcatKey,
        subcatLabel: LIB[patternKey].subcats[subcatKey].label,
        baseExercise: baseEx,
        exercise: ex
      });
      mem.patterns[patternKey].lastSubcat = subcatKey;
      mem.patterns[patternKey].lastExerciseBySubcat[subcatKey] = rawEx;
    }

    let optional = null;
    let optionalBase = null;
    let optionalType = null;
    if(mode === "FULL"){
      optionalType = mem.nextExtraType === "hypertrophy" ? "hypertrophy" : "core";
      optionalBase = pickExtra(optionalType, mem);
      optional = customExerciseName(optionalBase, exerciseSettings);
      mem.nextExtraType = optionalType === "core" ? "hypertrophy" : "core";
    }

    const circuit = picks;
    const finisher=createFinisher();
    finisher.name=customExerciseName(finisher.name,exerciseSettings);
    return { circuit, finisher, optional, optionalBase, optionalType, memNext: mem, kbCycleStep, ...(priority?{rootPriority:priority.name}:{}) };
  }

  // -------------------------
  // Confetti
  // -------------------------
  const confCanvas = document.getElementById('confettiCanvas');
  const confCtx = confCanvas.getContext('2d');
  function confettiBurst(ms=1400){
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const w = confCanvas.width = window.innerWidth;
    const h = confCanvas.height = window.innerHeight;
    confCanvas.style.display = 'block';
    const pieces = Array.from({length: 160}, () => ({
      x: Math.random()*w,
      y: -20 - Math.random()*h*0.2,
      vx: (Math.random()*2-1)*6,
      vy: 3 + Math.random()*8,
      s: 4 + Math.random()*6,
      r: Math.random()*Math.PI*2,
      vr: (Math.random()*2-1)*0.2,
      a: 1,
    }));
    const start = performance.now();
    const draw = (t) => {
      const elapsed = t - start;
      confCtx.clearRect(0,0,w,h);
      for(const p of pieces){
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.vy *= 0.99;
        p.vx *= 0.995;
        if(elapsed > ms*0.6) p.a = Math.max(0, 1 - (elapsed - ms*0.6) / (ms*0.4));
        confCtx.save();
        confCtx.globalAlpha = p.a;
        confCtx.translate(p.x,p.y);
        confCtx.rotate(p.r);
        // no fixed colors: use varying grayscale + accent tint
        const shade = 180 + Math.floor(Math.random()*60);
        confCtx.fillStyle = `rgba(${shade},${shade},${shade},${p.a})`;
        confCtx.fillRect(-p.s/2, -p.s/2, p.s, p.s*0.6);
        confCtx.restore();
      }
      if(elapsed < ms){ requestAnimationFrame(draw); }
      else { confCtx.clearRect(0,0,w,h); confCanvas.style.display='none'; }
    };
    requestAnimationFrame(draw);
  }

  // -------------------------
  // Rendering: Right panel (timers)
  // -------------------------
  const timers = {
    circuit: null,
    carry: null,
    zone2: null,
    mobility: null,
    walk: null,
    breathing: null,
  };

  let restTimeout=null,restDeadline=0;
  function resetRestButton(button){
    const seconds=button.dataset.restSeconds;
    button.textContent=seconds+'s rest';
    button.setAttribute('aria-pressed','false');
    button.setAttribute('aria-label','Start '+seconds+' seconds of rest');
  }
  function stopRest(){
    if(restTimeout)clearTimeout(restTimeout);
    restTimeout=null;restDeadline=0;
    const button=document.getElementById('btnRest');
    if(button)resetRestButton(button);
  }
  function startRest(seconds){
    const circuit=timers.circuit;
    if(!circuit?.running || circuit.left<=0)return;
    if(restDeadline){stopRest();return;}
    restDeadline=Date.now()+seconds*1000;
    const tick=()=>{
      const button=document.getElementById('btnRest');
      if(!button || !circuit.running || (circuit._endAt && circuit._endAt<=Date.now())){stopRest();return;}
      const left=Math.max(0,Math.ceil((restDeadline-Date.now())/1000));
      if(left===0){stopRest();playTimerSound('ting');return;}
      button.textContent='Rest '+fmt(left);button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Cancel rest, '+left+' seconds remaining');
      restTimeout=setTimeout(tick,250);
    };
    tick();
  }
  function measureTimerDock(){
    const dock=document.getElementById('rightCard');
    document.documentElement.style.setProperty('--timer-dock-space',Math.ceil(dock.getBoundingClientRect().height+32)+'px');
  }
  if(window.ResizeObserver)new ResizeObserver(measureTimerDock).observe(document.getElementById('rightCard'));
  window.addEventListener('resize',measureTimerDock);

  function renderRightNone(){
    stopRest();document.body.classList.remove("has-timer");
    const rightCard = document.getElementById("rightCard");
    if(rightCard) rightCard.classList.remove("active");
    rightInner.innerHTML = `
      <h2>Status</h2>
      <p class="small">No active timer.</p>
    `;
  }

  function renderRightTimer(title, timerId, trainingStyle){
    stopRest();document.body.classList.add("has-timer");
    const rightCard = document.getElementById("rightCard");
    if(rightCard) rightCard.classList.add("active");
    rightInner.innerHTML = `
      <h2>${title}</h2>
      <div class="label">Timer</div>
      <div id="timeDisplay" class="time" role="timer" aria-live="off">00:00</div>
      <div class="row timer-actions" style="margin-top:10px;">
        <button id="btnStart" class="btn primary">Start</button>
        <button id="btnPause" class="btn">Pause</button>
        <button id="btnResetT" class="btn">Reset</button>
        ${timerId === "circuit" ? '<button id="btnRest" class="btn good" disabled></button>' : ""}
      </div>
      <div id="sub" class="small" style="margin-top:10px;"></div>
      ${["circuit","carry"].includes(timerId)?'<p class="small timer-philosophy">Quality first. Leave something in reserve.</p>':""}
    `;

    requestAnimationFrame(measureTimerDock);
    const restButton=document.getElementById('btnRest');
    if(restButton){
      const seconds=trainingStyle==='capacity'||trainingStyle==='hypertrophy'?60:90;
      restButton.dataset.restSeconds=String(seconds);
      resetRestButton(restButton);
      restButton.onclick=()=>startRest(seconds);
    }
    const timeEl = document.getElementById('timeDisplay');
    const sub = document.getElementById('sub');

    const t = timers[timerId];
    if(!t){ timeEl.textContent = "--:--"; return; }

    const update = (left,total) => {
      timeEl.textContent = fmt(left);
      const startButton=document.getElementById('btnStart'),pauseButton=document.getElementById('btnPause');
      if(startButton){const finish=timerId==='circuit'&&left<=0;startButton.disabled=!finish&&(t.running||left<=0);startButton.textContent=finish?'Finish circuit':!t.running&&left>0&&left<t.total?'Resume':'Start';}
      if(pauseButton)pauseButton.disabled=!t.running;
      if(restButton)restButton.disabled=!t.running || left<=0;
      const pct = total ? Math.round((1 - left/total)*100) : 0;
      sub.textContent = timerId==='circuit'&&left<=0?'Tap Finish circuit to save your practice.':`${pct}%`;
      if(t._persistTick) t._persistTick(left, total);
      persistActive();
    };

    // rewire onTick
    t._onTick = update;
    update(t.left, t.total);

    document.getElementById('btnStart').addEventListener('click', () => {
      if(timerId==='circuit'&&t.left<=0){document.getElementById('btnFinish')?.click();return;}
      if(timerId==='circuit'||timerId==='zone2')prepareTimerAudio();
      if(timerId === 'walk' || timerId === 'mobility'){
        // no wakelock
      } else {
        requestWakeLock();
      }
      t.start(() => {
        if(timerId==='circuit'||timerId==='zone2')playTimerSound('gong');else beep(4);
        update(t.left,t.total);
        if(timerId==='circuit')stopRest();
        releaseWakeLock();
      });
      persistActive();
    });
    document.getElementById('btnPause').addEventListener('click', () => {
      stopRest();t.pause();update(t.left,t.total);
      if(timerId !== 'walk' && timerId !== 'mobility') releaseWakeLock();
      persistActive();
    });
    document.getElementById('btnResetT').addEventListener('click', () => {
      stopRest();t.reset();
      if(timerId !== 'walk' && timerId !== 'mobility') releaseWakeLock();
      persistActive();
    });
  }

  function emomSteps(active){
    const circuit=active?.session?.circuit||[],unilateral=circuit.filter(item=>isUnilateralExercise(item.baseExercise||item.exercise)),bilateral=circuit.filter(item=>!isUnilateralExercise(item.baseExercise||item.exercise));
    const sides=unilateral.flatMap(item=>[{item,side:'Left'},{item,side:'Right'}]);
    return [...sides,...bilateral.map(item=>({item,side:null}))];
  }
  function emomMarker(active,left,total){
    const steps=emomSteps(active),elapsed=Math.max(0,total-left),minute=Math.min(Math.floor(elapsed/60),Math.max(0,Math.floor((total-1)/60))),withinMinute=elapsed%60,capacity=isEmomCapacity(active),phase=capacity&&withinMinute>=20?'rest':'work',step=steps.length?steps[minute%steps.length]:null;
    return {minute,withinMinute,phase,step,cue:minute+'-'+phase};
  }
  function emomExerciseLabel(step){return step?step.item.exercise+(step.side?' · '+step.side:''):'';}
  function setEmomCue(active,marker){
    if(!marker?.step)return;
    const now=loadActive();if(!now||now.id!==active.id||now.emomCue===marker.cue)return;
    now.emomCue=marker.cue;saveActive(now);playTimerSound(marker.phase==='rest'?'gong':'ting');
  }
  function renderEmomTimer(active){
    stopRest();document.body.classList.add('has-timer');document.getElementById('rightCard').classList.add('active');
    const total=Number(active.circuitSeconds)||emomCircuitSeconds(active.total),capacity=isEmomCapacity(active),label=capacity?'20s work · 40s rest':'One quality set every minute';
    rightInner.innerHTML='<h2>PoS EMOM · '+(total/60)+' minutes</h2><div id="emomPhase" class="label">Ready</div><div id="emomExercise" class="emom-exercise" aria-live="polite">—</div><div id="timeDisplay" class="time" role="timer" aria-live="off">00:00</div><p id="emomNext" class="small"></p><div class="row timer-actions" style="margin-top:10px;"><button id="btnStart" class="btn primary">Start</button><button id="btnPause" class="btn">Pause</button><button id="btnResetT" class="btn">Reset</button></div><p class="small timer-philosophy">'+label+'. Quality first.</p>';
    requestAnimationFrame(measureTimerDock);
    const t=timers.circuit=makeTimer(total,left=>{const a=loadActive();if(a&&a.id===active.id){a.timers=a.timers||{};a.timers.circuitLeft=left;saveActive(a);}});t.left=Math.max(0,Math.min(total,active.timers?.circuitLeft??total));
    const update=(left,all)=>{
      const marker=emomMarker(active,left,all),current=emomExerciseLabel(marker.step),nextSteps=emomSteps(active),next=nextSteps.length?emomExerciseLabel(nextSteps[(marker.minute+1)%nextSteps.length]):'';
      document.getElementById('timeDisplay').textContent=fmt(left);
      document.getElementById('emomPhase').textContent=left<=0?'Complete':capacity?(marker.phase==='work'?'WORK · 20 seconds':'REST · 40 seconds'):'WORK · this minute';
      document.getElementById('emomExercise').textContent=current||'—';
      document.getElementById('emomNext').textContent=left<=0?'Tap Finish circuit to save your practice.':(marker.phase==='rest'?'Next minute: ':'Next: ')+next;
      const callout=document.getElementById('emomCueName'),detail=document.getElementById('emomCueDetail');if(callout)callout.textContent=current||'—';if(detail)detail.textContent=capacity?(marker.phase==='work'?'Work now · quality reps':'Rest now · next interval begins shortly'):'This minute · complete one quality set';
      const start=document.getElementById('btnStart'),pause=document.getElementById('btnPause');start.disabled=!(!t.running&&(left>0||left<=0));start.textContent=left<=0?'Finish circuit':left<all?'Resume':'Start';pause.disabled=!t.running;
      if(t.running&&left>0)setEmomCue(active,marker);
      t._persistTick(left,all);
    };
    t._onTick=update;update(t.left,t.total);
    document.getElementById('btnStart').onclick=()=>{if(t.left<=0){document.getElementById('btnFinish')?.click();return;}prepareTimerAudio();requestWakeLock();t.start(()=>{playTimerSound('gong');releaseWakeLock();update(t.left,t.total);});update(t.left,t.total);};
    document.getElementById('btnPause').onclick=()=>{t.pause();releaseWakeLock();update(t.left,t.total);};
    document.getElementById('btnResetT').onclick=()=>{t.reset();const a=loadActive();if(a?.id===active.id){delete a.emomCue;saveActive(a);}releaseWakeLock();update(t.left,t.total);};
  }

  // -------------------------
  // Active day state
  // -------------------------
  function loadDayState(){
    const st = loadJSON(LS_DAY_KEY);
    if(!st) return null;
    if(st.day !== todayKey()) return null;
    return st;
  }
  function saveDayState(st){ saveJSON(LS_DAY_KEY, st); }

  function loadActive(){
    const a = loadJSON(LS_ACTIVE_KEY);
    if(!a) return null;
    if(a.day !== todayKey()) return null;
    return a;
  }
  function saveActive(a){ saveJSON(LS_ACTIVE_KEY, a); }
  function clearActive(){ localStorage.removeItem(LS_ACTIVE_KEY);syncReminders(); }

  function setModePill(mode){
    if(!modePill) return;
    if(!mode || mode === "-"){
      modePill.style.display = 'none';
      modePill.innerHTML = '';
      return;
    }
    modePill.style.display = 'inline-flex';
    modePill.innerHTML = `Mode: <strong>${mode}</strong>`;
  }

  // -------------------------
  // Gate
  // -------------------------
  function applyPracticeRhythm(gateMode){ return {mode:gateMode,reason:null}; }

  function countCompletedPracticeSession(sessionNumber){
    const tc = loadTrainCount();
    const current = tc.n || 0;
    tc.n = Math.max(current, Number(sessionNumber) || current);
    saveTrainCount(tc);
    updateTrainPill();
  }

  function nextProgressionTrainingNumber(mode, practiceMode){
    if(practiceMode !== "progression") return null;
    if(!(mode === "FULL" || mode === "MINI")) return null;
    return (loadProgressCount().n || 0) + 1;
  }

  function countCompletedProgressionTrainingSession(active){
    if(!active || !(active.mode === "FULL" || active.mode === "MINI")) return;
    if(active.practiceMode !== "progression" || (active.modality && active.modality!=="kettlebell")) return;
    const pc = loadProgressCount();
    pc.n = (pc.n || 0) + 1;
    saveProgressCount(pc);
    updateTrainPill();
  }

  const WORKDAYS_KEY="wotb_workdays_v1";
  const WORKDAY_OVERRIDE_KEY="wotb_workday_override_v1";
  function gateMode(total){ return total===0 ? 'WALK' : total===1 ? 'RECOVERY' : total===2 ? 'MINI' : 'FULL'; }
  function modeName(mode){ return ({FULL:'Kettlebell circuit',MINI:'Kettlebell circuit',RECOVERY:'Active Recovery',WALK:'Walking',ZONE2:'Zone 2'})[mode] || mode; }
  function startPractice(day){
    const mode=day.modeLocked,sessionNumber=day.sessionNumber || (loadTrainCount().n || 0)+1;
    const base=sessionIdentity({day:todayKey(),mode,sessionNumber,gateVersion:2,...(day.recoveryRatings?{recoveryRatings:{...day.recoveryRatings}}:{})});
    if(mode==='FULL'||mode==='MINI'){
      const modality='kettlebell';
      const focus=sessionFocus();
      const session=generateSession('FULL');if(session.memNext)saveMemory(session.memNext);
      const circuitSeconds=getCircuitSeconds(day.total);
      day.circuitSeconds=circuitSeconds;saveDayState(day);
      saveActive({...base,phase:'TRAINING',session,modality,practiceMode:'progression',...focus,trainingNumber:day.trainingNumber || nextProgressionTrainingNumber(mode,'progression'),practiceFormat:'standard',circuitSeconds,timers:{circuitLeft:circuitSeconds,finisherLeft:session.finisher.minutes*60}});
    }else if(mode==='WALK') saveActive({...base,phase:'WALK_PICKER',timers:{}});
    else saveActive({...base,phase:'MOBILITY',timers:{mobilityLeft:DUR.mobilitySec},mobilityChecks:{}});
  }
  function validRecoveryRatings(r){return !!r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===3&&['recovery','energy','sleep'].every(k=>Number.isInteger(r[k])&&r[k]>=1&&r[k]<=5);}
  function recoveryRatingsText(r){return 'Recovery '+r.recovery+'/5 · Energy '+r.energy+'/5 · Sleep '+r.sleep+'/5';}
  function renderGate(existing){
    const ratings=validRecoveryRatings(existing?.recoveryRatings)?{...existing.recoveryRatings}:{recovery:null,energy:null,sleep:null};
    const fields=[['recovery','Recovery'],['energy','Energy'],['sleep','Sleep quality']];
    leftCard.innerHTML=welcomeBack()+'<div class="gate-heading"><p class="eyebrow">Daily check-in</p><h2>Recovery Gate</h2></div><p class="small">How do you feel today? Rate each area. Three stars or more keeps your usual training available.</p><div class="gate-grid">'+fields.map(([key,label])=>'<fieldset class="recovery-rating"><legend>'+label+'</legend><div class="rating-scale"><span class="small">Low</span><div class="rating-stars">'+[1,2,3,4,5].map(n=>'<label class="rating-star"><input type="radio" name="rating-'+key+'" data-rating="'+key+'" value="'+n+'" aria-label="'+label+': '+n+' of 5" '+(ratings[key]===n?'checked':'')+'><span aria-hidden="true">★</span></label>').join('')+'</div><span class="small">High</span></div><p class="small rating-value" data-rating-value="'+key+'" aria-live="polite"></p></fieldset>').join('')+'</div><div class="hr"></div><p id="gateAdvice" aria-live="polite"></p><button id="btnStartSession" class="btn primary" disabled>Start practice</button><div class="hr"></div><p class="small">Or choose a separate practice.</p><div class="gate-alternatives"><button id="btnGateKbMobility" class="btn">KB Mobility</button><button id="btnGateGeneralMobility" class="btn">Mobility</button><button id="btnGateZone2" class="btn">Zone 2</button></div>';
    const update=()=>{const complete=validRecoveryRatings(ratings),total=Object.values(ratings).filter(n=>n>=3).length;document.getElementById('gateAdvice').textContent=complete?total+'/3 areas at 3+ · '+modeName(gateMode(total)):'Rate all three areas to choose today’s practice.';document.getElementById('btnStartSession').disabled=!complete;fields.forEach(([key])=>{leftCard.querySelector('[data-rating-value="'+key+'"]').textContent=ratings[key]===null?'Not rated':ratings[key]+' / 5';leftCard.querySelectorAll('[data-rating="'+key+'"]').forEach(input=>input.parentElement.classList.toggle('filled',Number(input.value)<=ratings[key]));});};
    leftCard.querySelectorAll('[data-rating]').forEach(input=>input.onchange=()=>{ratings[input.dataset.rating]=Number(input.value);update();});
    document.getElementById('btnStartSession').onclick=()=>{if(!validRecoveryRatings(ratings))return;const scores=Object.fromEntries(Object.entries(ratings).map(([k,n])=>[k,n>=3])),total=Object.values(scores).filter(Boolean).length,mode=gateMode(total);const day={day:todayKey(),gateVersion:2,scores,recoveryRatings:{...ratings},total,modeLocked:mode,sessionNumber:(loadTrainCount().n||0)+1,trainingNumber:nextProgressionTrainingNumber(mode,'progression')};saveDayState(day);startPractice(day);boot();};
    document.getElementById('btnGateKbMobility').onclick=()=>startStandaloneSupport('kettlebell');
    document.getElementById('btnGateGeneralMobility').onclick=()=>startStandaloneSupport('general');
    document.getElementById('btnGateZone2').onclick=()=>startStandaloneSupport('zone2');
    update();renderRightNone();
  }

  function startCarry(autoStart=false){
    if(timers.carry) timers.carry.pause();
    const a = loadActive();
    if(!a) return;
    a.timers = a.timers || {};
    if(typeof a.timers.carryLeft !== 'number') a.timers.carryLeft = DUR.carrySec;
    saveActive(a);

    timers.carry = makeTimer(DUR.carrySec, (left,total) => {
      const active = loadActive();
      if(!active) return;
      active.timers = active.timers || {};
      active.timers.carryLeft = left;
      saveActive(active);
    });
    timers.carry.left = Math.max(0, a.timers.carryLeft ?? DUR.carrySec);

    renderRightTimer('Loaded Carry (05:00)', 'carry');
    if(autoStart){
      const startBtn = rightInner.querySelector('#btnStart');
      if(startBtn) startBtn.click();
    }
  }

  // -------------------------
  // Zone 2 timer
  // -------------------------
  function startZone2(autoStart=false){
    const a = loadActive();
    if(!a) return;
    a.timers = a.timers || {};
    if(typeof a.timers.zone2Left !== 'number') a.timers.zone2Left = DUR.zone2Sec;
    saveActive(a);

    timers.zone2 = makeTimer(DUR.zone2Sec, (left,total) => {
      const active = loadActive();
      if(!active) return;
      active.timers = active.timers || {};
      active.timers.zone2Left = left;
      saveActive(active);
    });
    timers.zone2.left = Math.max(0, a.timers.zone2Left ?? DUR.zone2Sec);

    renderRightTimer('Zone 2 (20:00)', 'zone2');
    if(autoStart){
      const startBtn = rightInner.querySelector('#btnStart');
      if(startBtn) startBtn.click();
    }
  }

  function renderBenchmarkZone2(active){
    leftCard.innerHTML = `
      <h2>Benchmark complete</h2>
      <p class="small">${escapeHTML(active.benchmarkResult || "The next progression cycle is ready.")}</p>
      <div class="hr"></div>
      <h2>Deload - 20 minutes Zone 2</h2>
      <p class="small">Easy aerobic work at a nasal-breathing pace. The Benchmark and this deload do not count as a training session.</p>
      <div class="hr"></div>
      <button id="btnFinishBenchmark" class="btn good">Finish deload day</button>
    `;
    setModePill("BENCHMARK");
    startZone2(false);
    document.getElementById("btnFinishBenchmark").addEventListener("click", () => {
      if(timers.zone2) timers.zone2.pause();
      releaseWakeLock();
      clearActive();
      confettiBurst();
      boot();
    });
  }

  // -------------------------
  // Training screen
  // -------------------------
  function renderTraining(active){
    if(active.modality && active.modality!=='kettlebell')return renderModalityTraining(active);
    if(active.practiceFormat!=='standard'){active.practiceFormat='standard';delete active.emom;if(![900,1200,1500,1800].includes(active.circuitSeconds))active.circuitSeconds=1200;active.timers=active.timers||{};if(!Number.isFinite(active.timers.circuitLeft))active.timers.circuitLeft=active.circuitSeconds;}
    sessionIdentity(active);saveActive(active);
    if(active.extrasChoicePending)return renderExtrasChoice(active);
    const extras=!!active.circuitCompleted,session=active.session;
    // An interrupted practice from an earlier version still completes with its original carry.
    if(extras&&!session.finisher)return renderLegacyExtrasTraining(active);
    const cycleInfo=Number.isInteger(session.kbCycleStep)?'<p class="small">Kettlebell · Session '+(session.kbCycleStep+1)+'/4 · No '+['hinge','push','pull','squat'][session.kbCycleStep]+' exercise in this circuit</p>':'';
    const circuitSeconds=[900,1200,1500,1800].includes(active.circuitSeconds)?active.circuitSeconds:1200;
    const circuitHeading='Main circuit · '+circuitSeconds/60+' minutes';
    const circuitHelp='Rest as needed; rest is included in the circuit time.';
    const card=(name,details,counterKey=null)=>{const image=exerciseImageSrc(name),counter=counterKey==='getup'?getUpCounter(active):counterKey?setCounter(active,counterKey,name):'';return '<div class="exercise"><div class="ex-left"><div class="ex-title">'+escapeHTML(name)+(isBigSixExercise(name)?'<span class="pill big-six '+(name==='Two-Arm Swing'?'big-six-variant':'')+'">Big Six</span>':'')+'</div><div class="ex-meta">'+details+'</div>'+counter+'</div>'+(image?'<button class="exercise-thumb-btn" data-ex-name="'+escapeHTML(name)+'" data-ex-img="'+image+'"><img class="exercise-thumb" src="'+image+'" alt="'+escapeHTML(name)+'"></button>':'')+'</div>';};
    leftCard.innerHTML='<h2>'+(extras?'Circuit complete ✓':'Today')+'</h2>'+cycleInfo+(active.rotationDay?'<p class="small">4:1 rotation · Hypertrophy circuit</p>':'')+
      (extras?'<p class="small">Your circuit is saved. Add an accessory if you want, then complete or skip today’s Finisher.</p>'+(session.optional?'<h3>Accessory</h3>'+card(session.optional,formatExtraPrescription(session.optionalBase||session.optional),'accessory'):'')+'<h3>'+escapeHTML(finisherKindLabel(session.finisher.kind))+' · '+session.finisher.minutes+' minutes</h3>'+card(session.finisher.name,session.finisher.kind==='carry'?'Choose a steady distance or quality walk.':('EMOM · 5–20 quality reps each minute'+(isUnilateralExercise(session.finisher.name)?' · Alternate hands each minute.':'')+(['One-Arm Swing','Snatch'].includes(session.finisher.name)?' Six consecutive rounds of 10+ at your current bell meet the volume check.':''))+(previousFinisherReps(session.finisher.name)?' · '+previousFinisherReps(session.finisher.name):''),session.finisher.kind==='carry'?null:'finisher'):
      '<details class="warmup"><summary>Warm-up</summary><ul class="warmup-list"><li>Three way neck</li><li>Fingers &amp; Wrist</li><li>Elbow Circles</li><li>Halo</li><li>Egyptian</li><li>Hip circles</li><li>Toes, Feet, Ankle</li><li>Prying Cobra</li><li>Frog</li><li>Tug Of War Squat</li></ul></details><details class="warmup getup-opener"><summary>Optional Get-Up opener · 3–5 × 1 + 1</summary><p class="small">Open when time allows. Skip it freely when today calls for the circuit only.</p>'+card('Get-Up','3–5 sets per side · each set is 1 + 1','getup')+'</details><h3>'+circuitHeading+'</h3><p class="small">'+circuitHelp+'</p><p class="small" style="margin:8px 0">Optional: record each completed set below. For one-sided exercises, count reps per side after completing both sides.</p><div style="display:grid;gap:10px">'+session.circuit.map((item,index)=>card(item.exercise,item.patternLabel+' · '+circuitPrescription(item,active),'circuit:'+index)).join('')+'</div><p class="small">After the circuit, choose whether to add an accessory and today’s Finisher.</p><div class="session-actions"><button id="btnFinish" class="btn primary">Finish circuit</button></div>');
    leftCard.querySelectorAll('[data-ex-img]').forEach(btn=>btn.onclick=()=>openExercisePreview(btn.dataset.exName,btn.dataset.exImg));
    bindSetCounters(active.id);bindExerciseLoads(active.id);bindGetUpCounter(active.id);
    bindAdditional();
    if(extras){renderFinisherTimer(active);}
    else{
      timers.circuit=makeTimer(circuitSeconds,(left)=>{const a=loadActive();if(a){a.timers.circuitLeft=left;saveActive(a);}});
      timers.circuit.left=Math.max(0,active.timers?.circuitLeft??circuitSeconds);renderRightTimer('Circuit ('+fmt(circuitSeconds)+')','circuit',active.trainingStyle);
    }
    if(!extras)document.getElementById('btnFinish').onclick=()=>confirmCircuitFinish(()=>{
      if(timers.circuit)timers.circuit.sync();
      const current=loadActive()||active;
      if(!extras){
        recordCompletionOnce(current);current.circuitCompleted=true;current.extrasChoicePending=true;saveActive(current);
        Object.values(timers).forEach(t=>{try{t?.pause();}catch{}});releaseWakeLock();boot();
      }else completeSession();
    });
    setModePill(modeName(active.mode));releaseWakeLock();
  }

  function confirmCircuitFinish(finish,noTimer=false){
    openModal({title:'Finish this circuit?',text:noTimer?'Save your strength practice and continue to the optional accessories.':'Save your strength practice and continue to the optional accessories. Your timer keeps running until you confirm.',actionsHTML:'<button id="keepCircuit" class="btn">Keep training</button><button id="confirmCircuit" class="btn primary">Finish circuit</button>'});
    document.getElementById('keepCircuit').onclick=closeModal;
    document.getElementById('confirmCircuit').onclick=()=>{closeModal();finish();};
  }
  function renderExtrasChoice(active){
    renderRightNone();releaseWakeLock();
    leftCard.innerHTML='<h2>Circuit complete ✓</h2><p>Your strength practice is saved.</p>'+completionReflection(active.id)+'<div class="hr"></div><p class="small">Would you like to add an accessory and today’s '+escapeHTML(finisherKindLabel(active.session.finisher?.kind||'carry'))+' Finisher? If you skip it, the same Finisher returns next time.</p><div class="extras-choice"><button id="btnAddExtras" class="btn primary">Add accessory &amp; Finisher</button><button id="btnFinishWithoutExtras" class="btn">Finish session</button></div>';
    document.getElementById('btnAddExtras').onclick=()=>{const a=loadActive();if(!a||a.id!==active.id)return;a.extrasChoicePending=false;a.extrasAccepted=true;if(!a.session.optional){const mem=loadMemory(),type=mem.nextExtraType==='hypertrophy'?'hypertrophy':'core';a.session.optionalType=type;a.session.optionalBase=pickExtra(type,mem);a.session.optional=customExerciseName(a.session.optionalBase);mem.nextExtraType=type==='core'?'hypertrophy':'core';saveMemory(mem);}saveActive(a);boot();};
    bindFeelings(leftCard);
    document.getElementById('btnFinishWithoutExtras').onclick=()=>{const a=loadActive();if(!a||a.id!==active.id)return;a.extrasChoicePending=false;a.finisherStatus='skipped';saveActive(a);completeSession();};
  }
  function renderFinisherTimer(active){
    stopRest();document.body.classList.add('has-timer');document.getElementById('rightCard').classList.add('active');
    const finisher=active.session.finisher,total=finisher.minutes*60,label=finisherKindLabel(finisher.kind);
    rightInner.innerHTML='<h2>'+escapeHTML(label)+' · '+finisher.minutes+' minutes</h2><div id="timeDisplay" class="time" role="timer" aria-live="off"></div><div class="row timer-actions"><button id="btnStartFinisher" class="btn primary">'+(finisher.kind==='carry'?'Start timer':'Start EMOM')+'</button><button id="btnSkipFinisher" class="btn">Skip Finisher</button></div><p class="small timer-philosophy">'+(finisher.kind==='carry'?'Move steadily; cover the greatest safe distance you can with good posture.':'A clear tone marks each new minute. Enter reps per round once for the whole finisher.')+'</p>';
    const t=makeTimer(total,left=>{const a=loadActive();if(a&&a.id===active.id){a.timers=a.timers||{};a.timers.finisherLeft=left;saveActive(a);}});timers.finisher=t;t.left=Math.max(0,active.timers?.finisherLeft??total);
    let lastCueSecond=t.left;
    const start=document.getElementById('btnStartFinisher'),skip=document.getElementById('btnSkipFinisher');
    const update=()=>{document.getElementById('timeDisplay').textContent=fmt(t.left);start.textContent=t.left<=0?'Finish session':t.running?'Pause timer':t.left<total?(finisher.kind==='carry'?'Resume timer':'Resume EMOM'):(finisher.kind==='carry'?'Start timer':'Start EMOM');skip.hidden=t.left<=0;};
    t._onTick=(left,seconds)=>{
      t._persistTick(left,seconds);
      if(t.running && left>0 && left<lastCueSecond){
        const untilMinute=left%60;
        if(untilMinute===0)playTimerSound('ting');
        else if(untilMinute<=3)playTimerSound('countdown');
      }
      lastCueSecond=left;
      update();
    };update();requestAnimationFrame(measureTimerDock);
    start.onclick=()=>{if(t.left<=0){const a=loadActive();if(a){a.finisherStatus='completed';saveActive(a);}completeSession();return;}if(t.running){t.pause();releaseWakeLock();update();return;}prepareTimerAudio();requestWakeLock();if(t.left===total)playTimerSound('ting');t.start(()=>{playTimerSound('gong');releaseWakeLock();update();});update();};
    skip.onclick=()=>{t.pause();const a=loadActive();if(a){a.finisherStatus='skipped';saveActive(a);}completeSession();};
  }
  function renderLegacyExtrasTraining(active){
    leftCard.innerHTML='<h2>Circuit complete ✓</h2><p class="small">This practice began before Finishers were introduced. You can complete its original accessory and carry without changing its history.</p>'+(active.session.optional?'<h3>Accessory</h3><div class="exercise"><div class="ex-left"><div class="ex-title">'+escapeHTML(active.session.optional)+'</div>'+setCounter(active,'accessory',active.session.optional)+'</div></div>':'');
    bindSetCounters(active.id);bindExerciseLoads(active.id);renderCarryFinishTimer(active);setModePill(modeName(active.mode));
  }
  function renderCarryFinishTimer(active){
    stopRest();rightInner.innerHTML='<h2>Loaded Carry · 5 minutes</h2><div id="timeDisplay" class="time"></div><button id="btnLegacyFinish" class="btn primary">Finish session</button>';
    document.getElementById('timeDisplay').textContent='—';document.getElementById('btnLegacyFinish').onclick=()=>{const a=loadActive();if(a){a.carryStatus='skipped';saveActive(a);}completeSession();};
  }

  function renderMobility(active){
    if(active.mobilityPlan)return renderMobilityPlan(active);
    renderRightNone();releaseWakeLock();
    leftCard.innerHTML='<h2>Active Recovery</h2><p class="small">Choose a routine or use your own. Follow the creator on YouTube, then return here to log what you completed. Videos need an internet connection.</p><div style="display:grid;gap:12px">'+RECOVERY_ROUTINES.map(r=>'<div class="exercise"><div class="ex-left"><label class="weekday-option"><input type="radio" name="recoveryRoutine" value="'+r.id+'" '+(active.recoveryRoutine===r.id?'checked':'')+'><span>'+escapeHTML(r.title)+'</span></label><p class="small">'+escapeHTML(r.maker)+'</p><a class="btn" data-recovery-video="'+r.id+'" href="https://www.youtube.com/watch?v='+r.id+'" '+(window.BellWidget?'':'target="_blank"')+' rel="noopener noreferrer">Open on YouTube ↗</a></div></div>').join('')+'<label class="weekday-option"><input type="radio" name="recoveryRoutine" value="own" '+(active.recoveryRoutine==='own'?'checked':'')+'><span>My own recovery</span></label></div><div class="hr"></div><div class="row"><button id="btnFinish" class="btn primary" '+(validRecoveryRoutine(active.recoveryRoutine)?'':'disabled')+'>Log active recovery</button><button id="btnAddWalk" class="btn">Add walk</button><button id="btnAddBreath" class="btn">Add breathing</button></div>';
    const select=id=>{const a=loadActive();if(!a||a.id!==active.id||!validRecoveryRoutine(id))return;a.recoveryRoutine=id;saveActive(a);leftCard.querySelector('input[value="'+id+'"]').checked=true;document.getElementById('btnFinish').disabled=false;};
    leftCard.querySelectorAll('[name="recoveryRoutine"]').forEach(input=>input.onchange=()=>select(input.value));
    leftCard.querySelectorAll('[data-recovery-video]').forEach(link=>link.onclick=()=>select(link.dataset.recoveryVideo));
    document.getElementById('btnFinish').onclick=()=>{if(validRecoveryRoutine(loadActive()?.recoveryRoutine))completeSession();};
    document.getElementById('btnAddWalk').onclick=renderWalkPicker;
    document.getElementById('btnAddBreath').onclick=renderBreathPicker;
    setModePill('Active Recovery');
  }
  function renderMobilityPlan(active){
    renderRightNone();releaseWakeLock();
    const plan=MOBILITY_PLANS[active.mobilityPlan];if(!plan){clearActive();return boot();}
    const groups=plan.groups||[['Practice',plan.items]];
    leftCard.innerHTML='<h2>'+escapeHTML(plan.title)+'</h2><p class="small">Move with attention. Check off what you complete; the whole flow is optional and adaptable.</p>'+groups.map(([heading,items])=>'<h3>'+escapeHTML(heading)+'</h3><div style="display:grid;gap:8px">'+items.map((item,index)=>{const key=heading+'-'+index;return '<label class="weekday-option"><input type="checkbox" data-mobility-check="'+escapeHTML(key)+'" '+(active.mobilityChecks?.[key]?'checked':'')+'><span>'+escapeHTML(item)+'</span></label>';}).join('')+'</div>').join('')+'<div class="hr"></div><div class="row"><button id="finishMobilityPlan" class="btn primary">Finish &amp; log</button><button id="discardMobilityPlan" class="btn">Discard</button></div>';
    leftCard.querySelectorAll('[data-mobility-check]').forEach(box=>box.onchange=()=>{const a=loadActive();if(!a||a.id!==active.id)return;a.mobilityChecks=a.mobilityChecks||{};a.mobilityChecks[box.dataset.mobilityCheck]=box.checked;saveActive(a);});
    document.getElementById('finishMobilityPlan').onclick=()=>completeSession();
    document.getElementById('discardMobilityPlan').onclick=()=>{clearActive();boot();};
    setModePill('Mobility');
  }

  // -------------------------
  // Walk
  // -------------------------
  function renderWalkPicker(){
    leftCard.innerHTML = `
      <h2>Walking</h2>
      <p class="small">Choose duration (no wakelock).</p>
      <div class="row" style="margin-top:10px;">
        <button class="btn rec" data-w="600">10 min</button>
        <button class="btn rec" data-w="1200">20 min</button>
        <button class="btn rec" data-w="1800">30 min</button>
      </div>
      <div class="hr"></div>
      <div class="row">
        <button id="btnBack" class="btn">Back</button>
      </div>
    `;
    leftCard.querySelectorAll('button[data-w]').forEach(b => {
      b.addEventListener('click', () => {
        const sec = Number(b.getAttribute('data-w'));
        const a = loadActive() || { day: todayKey(), mode:'RECOVERY', phase:'WALK', timers:{} };
        a.phase = 'WALK';
        a.timers = a.timers || {};
        a.timers.walkLeft = sec;
        saveActive(a);
        boot();
      });
    });
    document.getElementById('btnBack').addEventListener('click', () => { const a=loadActive(); if(a?.mode==='WALK'){clearActive();localStorage.removeItem(LS_DAY_KEY);} boot(); });
    renderRightNone();
    // Check the completed-session Bell Test reminder.
    try{ maybeShowBellTestReminder(); }catch{}

    setModePill('-');
  }

  function renderWalk(active){
    leftCard.innerHTML = `
      <h2>Walking</h2>
      <p class="small">You do not need to keep the screen on.</p>
      <div class="hr"></div>
      <div class="row">
        <button id="btnBack" class="btn">Back</button>
        <button id="btnFinish" class="btn danger">Finish session</button>
      </div>
    `;

    timers.walk = makeTimer(active.timers.walkLeft ?? 600, (left,total) => {
      const a = loadActive();
      if(!a) return;
      a.timers.walkLeft = left;
      saveActive(a);
    });
    timers.walk.left = Math.max(0, active.timers.walkLeft ?? 600);
    renderRightTimer('Walk', 'walk');
    setModePill('-');
    releaseWakeLock();

    document.getElementById('btnBack').addEventListener('click', () => { active.phase = active.mode==='WALK' ? 'WALK_PICKER' : 'MOBILITY'; saveActive(active); boot(); });
    document.getElementById('btnFinish').addEventListener('click', () => completeSession());
  }

  // -------------------------
  // Breathing
  // -------------------------
  function renderBreathPicker(){
    leftCard.innerHTML = `
      <h2>Breathing (3-1-6-2)</h2>
      <p class="small">Choose duration (wakelock stays on during the timer).</p>
      <div class="row" style="margin-top:10px;">
        <button class="btn primary" data-b="300">5 min</button>
        <button class="btn primary" data-b="600">10 min</button>
      </div>
      <div class="hr"></div>
      <div class="row">
        <button id="btnBack" class="btn">Back</button>
      </div>
    `;
    leftCard.querySelectorAll('button[data-b]').forEach(b => {
      b.addEventListener('click', () => {
        const sec = Number(b.getAttribute('data-b'));
        const a = loadActive() || { day: todayKey(), mode:'RECOVERY', phase:'BREATHING', timers:{} };
        a.phase = 'BREATHING';
        a.timers = a.timers || {};
        a.timers.breathLeft = sec;
        a.timers.breathPhase = 'IN';
        a.timers.breathPhaseLeft = 3;
        saveActive(a);
        boot();
      });
    });
    document.getElementById('btnBack').addEventListener('click', () => boot());
    renderRightNone();
    // Check the completed-session Bell Test reminder.
    try{ maybeShowBellTestReminder(); }catch{}

    setModePill('-');
  }

  const breathSeq = [
    { phase:'IN', sec:3, scale:1.20 },
    { phase:'HOLD', sec:1, scale:1.20 },
    { phase:'OUT', sec:6, scale:0.80 },
    { phase:'HOLD', sec:2, scale:0.80 },
  ];

  function renderBreathing(active){
    leftCard.innerHTML = `
      <h2>Breathing (3-1-6-2)</h2>
      <div class="breathBox">
        <div class="ring">
          <div class="ringInner" id="ringInner">
            <div>
              <div class="phase" id="phaseTxt">IN</div>
              <div class="phaseSub" id="phaseSub">3s</div>
            </div>
          </div>
        </div>
        <div class="progress"><div id="prog"></div></div>
        <div class="small" id="totalLeft">-</div>
      </div>
      <div class="hr"></div>
      <div class="row">
        <button id="btnBack" class="btn">Back</button>
        <button id="btnFinish" class="btn danger">Finish session</button>
      </div>
    `;

    const ringInner = document.getElementById('ringInner');
    const phaseTxt = document.getElementById('phaseTxt');
    const phaseSub = document.getElementById('phaseSub');
    const prog = document.getElementById('prog');
    const totalLeft = document.getElementById('totalLeft');

    function setPhase(p){
      phaseTxt.textContent = p.phase;
      ringInner.style.transform = `scale(${p.scale})`;
    }

    // Initialize from active
    const total = active.timers.breathTotal ?? (active.timers.breathTotal = (active.timers.breathLeft ?? 300));
    const breathCycleSec = breathSeq.reduce((sum, p) => sum + p.sec, 0);
    let lastBreathPhase = active.timers.breathPhase || 'IN';

    function syncBreathPhase(a, allowBeep=false){
      a.timers = a.timers || {};
      const left = Math.max(0, a.timers.breathLeft ?? total);
      const elapsed = Math.max(0, total - left);
      let cyclePos = breathCycleSec ? elapsed % breathCycleSec : 0;
      let phase = breathSeq[0];
      for(const candidate of breathSeq){
        if(cyclePos < candidate.sec){
          phase = candidate;
          break;
        }
        cyclePos -= candidate.sec;
      }

      const nextLeft = Math.max(1, phase.sec - Math.floor(cyclePos));
      const changed = a.timers.breathPhase && a.timers.breathPhase !== phase.phase;
      a.timers.breathPhase = phase.phase;
      a.timers.breathPhaseLeft = nextLeft;
      a.timers.breathPhaseSec = phase.sec;

      if(allowBeep && changed && lastBreathPhase !== phase.phase){
        beep(1);
      }
      lastBreathPhase = phase.phase;
      return phase;
    }

    function updateUI(){
      const a = loadActive();
      if(!a) return;
      const phase = syncBreathPhase(a, false);
      saveActive(a);
      const left = a.timers.breathLeft;
      const pct = total ? (1 - left/total) * 100 : 0;
      prog.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      totalLeft.textContent = `${fmt(left)} left`;
      phaseTxt.textContent = a.timers.breathPhase;
      phaseSub.textContent = `${a.timers.breathPhaseLeft}s`;
      ringInner.style.transform = `scale(${phase.scale})`;
    }

    // Breathing timer is custom (phase-based)
    if(timers.breathing) timers.breathing.pause();

    timers.breathing = makeTimer(active.timers.breathLeft ?? 300, (left, totalIgnored) => {
      const a = loadActive();
      if(!a) return;
      a.timers.breathLeft = left;
      syncBreathPhase(a, timers.breathing && timers.breathing.running);
      saveActive(a);
      updateUI();
    });
    timers.breathing.left = Math.max(0, active.timers.breathLeft ?? 300);

    // Right panel for breathing uses timers.breathing (start/pause/reset), but with wakelock
    renderRightTimer('Breathing', 'breathing');
    setModePill('-');

    // Patch the right panel buttons to also control wakelock
    const startBtn = rightInner.querySelector('#btnStart');
    const pauseBtn = rightInner.querySelector('#btnPause');
    const resetBtn = rightInner.querySelector('#btnResetT');

    startBtn.addEventListener('click', () => {
      requestWakeLock();
      const a = loadActive();
      if(!a) return;
      // if no phase init
      if(!a.timers.breathPhase){ a.timers.breathPhase = 'IN'; a.timers.breathPhaseLeft = 3; }
      syncBreathPhase(a, false);
      saveActive(a);
    }, { once:false });

    pauseBtn.addEventListener('click', () => {
      // pause already handled by renderRightTimer
      releaseWakeLock();
    }, { once:false });

    resetBtn.addEventListener('click', () => {
      const a = loadActive();
      if(!a) return;
      a.timers.breathLeft = a.timers.breathTotal ?? (a.timers.breathTotal = (a.timers.breathLeft ?? 300));
      a.timers.breathPhase = 'IN';
      a.timers.breathPhaseLeft = 3;
      a.timers.breathPhaseSec = 3;
      saveActive(a);
      timers.breathing.reset();
      releaseWakeLock();
      updateUI();
    }, { once:false });

    // bootstrap phase visuals
    const a0 = loadActive();
    if(a0 && !a0.timers.breathPhase){
      a0.timers.breathPhase = 'IN';
      a0.timers.breathPhaseLeft = 3;
      a0.timers.breathPhaseSec = 3;
      saveActive(a0);
    }
    updateUI();

    document.getElementById('btnBack').addEventListener('click', () => {
      releaseWakeLock();
      const a = loadActive();
      if(a){ a.phase = 'MOBILITY'; saveActive(a); }
      boot();
    });
    document.getElementById('btnFinish').addEventListener('click', () => {
      releaseWakeLock();
      completeSession();
    });

    // ensure no wakelock until user starts
    releaseWakeLock();
  }

  // -------------------------
  // Persistence helpers for right timer (generic)
  // -------------------------
  function persistActive(){
    // timers already persist via onTick, this is a no-op helper now
  }

  // -------------------------
  // Session completion
  // -------------------------
  function recordCompletionOnce(active){
    if(!active) return;
    sessionIdentity(active);
    if(active.completionRecorded){if(readLogbook().some(r=>r.id===active.id))writePracticeLog(active);return;}
    active.completedAt=Date.now();writePracticeLog(active);advancePatternCycle(active);advanceStrengthRotation(active);
    recordWidgetCompletion(active.mode==='FULL'||active.mode==='MINI'?'training':'recovery');
    if(!active.supplemental&&typeof active.sessionNumber==='number'){countCompletedPracticeSession(active.sessionNumber);countCompletedProgressionTrainingSession(active);}
    active.completionRecorded=true;saveActive(active);
    const day=loadDayState();if(day&&!active.supplemental){day.completed=true;saveDayState(day);}
  }
  const PENDING_EXTRAS_KEY='pos_pending_extras_v1';
  function pendingExtras(){
    const a=loadJSON(PENDING_EXTRAS_KEY);
    if(!a||a.day!==todayKey()||(a.finisherStatus==='completed'||a.carryStatus==='completed')||!a.completionRecorded||!readLogbook().some(r=>r.id===a.id&&r.kind==='training'))return null;
    return a;
  }
  function laterExtrasButton(){return pendingExtras()?'<button id="btnLaterExtras" class="btn">Add accessory &amp; Finisher</button>':'';}
  function bindLaterExtras(){const button=document.getElementById('btnLaterExtras');if(button)button.onclick=()=>{
    if(loadActive())return;const a=pendingExtras();if(!a)return;
    a.extrasResume=true;a.extrasAccepted=true;a.extrasChoicePending=false;a.circuitCompleted=true;
    if(!a.session.optional){const mem=loadMemory(),type=mem.nextExtraType==='hypertrophy'?'hypertrophy':'core';a.session.optionalType=type;a.session.optionalBase=pickExtra(type,mem);a.session.optional=customExerciseName(a.session.optionalBase);mem.nextExtraType=type==='core'?'hypertrophy':'core';saveMemory(mem);}
    delete a.finisherStatus;delete a.carryStatus;saveActive(a);boot();
  };}
  function completeSession(){
    const a=loadActive();recordCompletionOnce(a);
    if(a&&["FULL","MINI"].includes(a.mode)&&(!a.modality||a.modality==="kettlebell")){if((a.session?.finisher?a.finisherStatus:a.carryStatus)!=="completed")saveJSON(PENDING_EXTRAS_KEY,a);else if(loadJSON(PENDING_EXTRAS_KEY)?.id===a.id)localStorage.removeItem(PENDING_EXTRAS_KEY);}
    const summaryLine=a?.mode==='ZONE2'?'Zone 2 saved in your logbook.':a && (a.mode==='FULL'||a.mode==='MINI') ? 'Training saved.' : 'Recovery saved.';
    clearActive();
    document.body.classList.remove("practicing");
    // keep day state locked until tomorrow OR user resets; this matches your idea
    // (If you want unlock on finish, uncomment next line)
    // localStorage.removeItem(LS_DAY_KEY);

    // Stop timers and wakelock
    Object.values(timers).forEach(t => { try{ t && t.pause && t.pause(); }catch{} });
    releaseWakeLock();

    confettiBurst();
    btnMain.textContent = 'Options';
    btnMain.classList.add('main-action');
    setModePill("-");

    if(a&&!a.supplemental&&!a.extrasResume){
      const fs = loadFullStreak();
      if(a.mode === 'FULL'){
        fs.n = (fs.n || 0) + 1;
      } else {
        fs.n = 0;
      }
      saveFullStreak(fs);
    }
    // Show summary screen
    leftCard.innerHTML = `
      <h2>Session complete ✓</h2>
      <p class="small">${summaryLine}</p>
      <p class="completion-philosophy"><strong>The practice is the path.</strong><br>You do not chase the perfect workout; you show up, do the work, and keep building the foundation.</p>
      ${completionReflection(a?.id,!(a?.extrasAccepted||a?.extrasResume))}
      <div class="hr"></div>
      <div class="row"><button id="btnHome" class="btn primary">Back to start</button>${laterExtrasButton()}</div>
      ${extraSessionButton()}
    `;
    bindAdditional();bindLaterExtras();bindFeelings(leftCard);
    document.getElementById('btnHome').addEventListener('click', () => {
      // allow new start same day only if you reset; otherwise show locked state
      boot();
    });
    renderRightNone();
    // Check the completed-session Bell Test reminder.
    try{ maybeShowBellTestReminder(); }catch{}

  }

  // -------------------------
  // Boot / Router
  // -------------------------
  function boot(){
    if(!welcomeAccepted()){showSafetyNotice();return;}
    if(localStorage.getItem('pos_intro_seen_v1')!==WELCOME_VERSION){showProgramIntroduction();return;}
    if(maybeOpeningScreen())return;
    syncWidget();
    localStorage.removeItem("wotb_focus_pending_v3"); // Retired cycle-choice screen.
    updateTrainPill();
    updateKettlebellOnlyPill();
    initTrainPillEditor();
    
    const day = loadDayState();
    const active = loadActive();
    document.body.classList.toggle("practicing",!!active);

    if(active && active.phase==='TRAINING' && active.gateVersion!==2){
      active.practiceMode='progression';active.trainingStyle=getTrainingStyle();active.gateVersion=2;
      active.timers=active.timers||{};active.timers.circuitLeft=Math.min(1200,active.timers.circuitLeft??1200);saveActive(active);
    }
    if(active){
      btnMain.textContent = 'Options';
      // route by phase
      if(active.phase === 'ZONE2') return renderZone2Session(active);
      if(active.phase === 'TRAINING') return renderTraining(active);
      if(active.phase === 'BELL_TEST') return renderBellTestTraining(active);
      if(active.phase === 'BENCHMARK_ZONE2') return renderBenchmarkZone2(active);
      if(active.phase === 'MOBILITY')  return renderMobility(active);
      if(active.phase === 'WALK_PICKER') return renderWalkPicker();
      if(active.phase === 'WALK')      return renderWalk(active);
      if(active.phase === 'BREATHING') return renderBreathing(active);
    }

    const mandatoryRestUntil = postBenchmarkRestUntil();
    if(mandatoryRestUntil){
      btnMain.textContent = 'Options';
      setModePill("TEST COMPLETE");
      renderRightNone();
      leftCard.innerHTML = `
        <h2>Bell Test Complete</h2>
        <p class="small">Today's Candidate Bell Test counts as your practice. There is no additional mandatory rest period.</p>
        <div class="hr"></div>
        <div class="benchmarkHistoryItem">
          <strong>Return tomorrow and use the normal Recovery Gate</strong>
          <div class="small">Settings and Bell Test history remain available.</div>
        </div>
      `;
      return;
    }

    if(day && day.modeLocked){
      btnMain.textContent='Options';renderRightNone();
      const heading='<h2>'+(day.completed?'Practice complete ✓':'Today’s practice')+'</h2><p class="small">'+modeName(day.modeLocked)+'</p>';
      if(day.completed){
        const extras=laterExtrasButton();
        leftCard.innerHTML=heading+(extras?'<div class="row">'+extras+'</div>':'')+extraSessionButton();
        bindAdditional();bindLaterExtras();
      }else{
        leftCard.innerHTML=heading+'<div class="row"><button id="btnStartFromLock" class="btn primary">Open practice</button><button id="btnResetDay" class="btn">Change today’s gate</button></div>';
        document.getElementById('btnStartFromLock').onclick=()=>{startPractice(day);boot();};
        document.getElementById('btnResetDay').onclick=()=>{localStorage.removeItem(LS_DAY_KEY);clearActive();boot();};
      }
      return;
    }

    // default: gate
    btnMain.textContent = 'Options';
    renderGate(null);
    if(shouldShowFirstRunOnboarding()) openFirstRunOnboarding();
  }

  const REMINDERS_KEY='pos_reminders_v1';
  function reminderSettings(){const p=loadJSON(REMINDERS_KEY)||{};return {practice:{enabled:p.practice?.enabled===true,time:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(p.practice?.time)?p.practice.time:'17:00'},extras:{enabled:p.extras?.enabled===true,time:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(p.extras?.time)?p.extras.time:'20:00'}};}
  function reminderState(){
    const today=todayKey(),a=loadActive(),pending=pendingExtras();
    const practiced=practiceRecords().some(r=>{const d=new Date(r.completedAt),day=r.day||d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return day===today;})||loadBenchmarkHistory().some(r=>{const d=new Date(r.date);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')===today;});
    const savedCircuit=a?.day===today&&a.completionRecorded&&a.circuitCompleted&&a.extrasChoicePending&&(!a.modality||a.modality==='kettlebell');
    return {config:reminderSettings(),practiceDay:practiced?today:'',extrasDay:(pending&&!a)||savedCircuit?today:'',activeDay:savedCircuit?'':a?.day||''};
  }
  function syncReminders(){try{if(window.BellReminders)BellReminders.update(JSON.stringify(reminderState()));}catch{}}
  function refreshReminderPermission(){const status=document.getElementById('reminderPermission');if(!status)return;const native=!!window.BellReminders,allowed=native&&BellReminders.allowed();status.textContent=!native?'Scheduled notifications are available in the Android app. Your preferences can still be saved here.':allowed?'Notifications are allowed. Android may deliver reminders later to save battery.':'Notifications are blocked. Allow them in Android to receive reminders.';const button=document.getElementById('allowReminders');if(button)button.hidden=!native||allowed;}
  function openReminderSettings(){
    const prefs=reminderSettings();
    const row=(kind,title,help)=>'<section class="reminder-setting"><label class="cal-skill"><input type="checkbox" id="reminder-'+kind+'" '+(prefs[kind].enabled?'checked':'')+'><span><strong>'+title+'</strong><span class="small">'+help+'</span></span></label><label class="cal-weight">Time<input type="time" id="time-'+kind+'" value="'+prefs[kind].time+'" required></label></section>';
    openModal({title:'Reminders',text:'A gentle invitation, only when it is relevant. Times use your phone’s local timezone.',bodyHTML:row('practice','No practice yet','Only if no strength, Zone 2, walking, recovery or test has been completed today.')+row('extras','Accessory & Finisher','Only if extra work from a completed kettlebell session is still available today.')+'<p id="reminderPermission" class="small" role="status"></p><button id="allowReminders" class="btn" hidden>Allow notifications</button>',actionsHTML:'<button id="cancelReminders" class="btn">Cancel</button><button id="saveReminders" class="btn primary">Save</button>'});
    const update=()=>{for(const kind of ['practice','extras'])document.getElementById('time-'+kind).disabled=!document.getElementById('reminder-'+kind).checked;};
    for(const kind of ['practice','extras'])document.getElementById('reminder-'+kind).onchange=update;
    update();refreshReminderPermission();document.getElementById('allowReminders').onclick=()=>BellReminders.requestPermission();
    document.getElementById('cancelReminders').onclick=openPracticeModeSelector;
    document.getElementById('saveReminders').onclick=()=>{const value={};for(const kind of ['practice','extras']){const time=document.getElementById('time-'+kind);if(!time.reportValidity())return;value[kind]={enabled:document.getElementById('reminder-'+kind).checked,time:time.value||prefs[kind].time};}saveJSON(REMINDERS_KEY,value);syncReminders();if(window.BellReminders&&(value.practice.enabled||value.extras.enabled)&&!BellReminders.allowed())BellReminders.requestPermission();openPracticeModeSelector();};
  }
  function canChangeCircuitStyle(active) {
    return active?.phase === 'TRAINING' && ['FULL','MINI'].includes(active.mode) &&
      (!active.modality || ['kettlebell','bodyweight'].includes(active.modality)) &&
      !active.circuitCompleted && !active.completionRecorded;
  }
  function openTrainingStyleSettings(){
    const active = loadActive();
    const editing = canChangeCircuitStyle(active);
    const current=getTrainingStyle(),rotation=strengthRotation();
    openModal({
      title:'Training style',
      text:editing ? 'Your choice applies to this circuit and future sessions. Your recorded reps are kept.' : 'Choose your focus for future sessions.',
      bodyHTML:`<div class="weekday-options">
        <label class="settings-link settings-toggle">
          <span><strong id="pathLabel">Path of Hypertrophy</strong><small id="pathDescription">Switch your training focus from strength to hypertrophy.</small></span>
          <input id="hypertrophyFocus" type="checkbox" role="switch" aria-labelledby="pathLabel" aria-describedby="pathDescription" ${current==='capacity'?'checked':''}>
        </label>
        <label id="rotationOption" class="settings-link settings-toggle">
          <span><strong>4:1 rotation</strong><small>After four completed Strength circuits, train one Hypertrophy circuit.</small></span>
          <input id="strengthRotation" type="checkbox" ${rotation.enabled?'checked':''} aria-label="4:1 rotation">
        </label>
        <label id="capacityBellOption" class="settings-link settings-toggle">
          <span><strong>Use one lighter bell for Hypertrophy</strong><small>Use ${capacityBellKg()} kg for the fifth circuit. Strength uses ${getCurrentBellKg()} kg.</small></span>
          <input id="capacityBellInput" type="checkbox" ${capacityBellEnabled()?'checked':''} aria-label="Use one lighter bell for Hypertrophy">
        </label>
      </div>`,
      actionsHTML:'<button id="cancelTrainingStyle" class="btn">Cancel</button><button id="saveTrainingStyle" class="btn primary">Save style</button>'
    });
    const toggle=document.getElementById('hypertrophyFocus');
    const rotationInput=document.getElementById('strengthRotation');
    const update=()=>{
      document.getElementById('rotationOption').hidden=toggle.checked;
      document.getElementById('capacityBellOption').hidden=toggle.checked||!rotationInput.checked;
    };
    rotationInput.onchange=update;
    toggle.onchange=update;
    update();
    document.getElementById('cancelTrainingStyle').onclick=openPracticeModeSelector;
    document.getElementById('saveTrainingStyle').onclick = () => {
      const selected = toggle.checked ? 'capacity' : 'strength';
      saveTrainingStyle(selected);
      if(selected==='strength'&&!!rotation.enabled!==rotationInput.checked)
        saveJSON(CAPACITY_RHYTHM_KEY,{enabled:rotationInput.checked,completed:0,lastSessionId:null});
      if (!document.getElementById('capacityBellOption').hidden) setCapacityBellEnabled(document.getElementById('capacityBellInput').checked);
      const session = loadActive();
      if (editing && canChangeCircuitStyle(session) && session.id === active.id) {
        const focus=sessionFocus(session.modality);
        if (session.trainingStyle!==focus.trainingStyle||session.bellKg!==focus.bellKg||!!session.rotationDay!==focus.rotationDay) {
          Object.assign(session,focus);
          for(const [key,load] of Object.entries(session.exerciseLoads||{})){
            if(load.mode==='default'&&!(session.setCounts?.[key]>0)&&!(session.repEntries?.[key]||[]).some(Number.isInteger))load.kg=focus.bellKg;
          }
          for (const [key, entries] of Object.entries(session.repEntries || {})) {
            if (!key.startsWith('circuit:') || !entries.length || entries.includes(null) || entries.length >= 3333) continue;
            const range = repRange(session,key);
            if (entries.every(n => n < range.min || n > range.max)) entries.push(null);
          }
          saveActive(session);
        }
        closeModal();
        boot();
        return;
      }
      closeModal();
      openPracticeModeSelector();
    };
  }
  function practiceFormatSummary(){return 'Standard circuit timer';}
  function openPracticeModeSelector(){
    stopRest();
    Object.values(timers).forEach(t=>{try{t?.pause();}catch{}});
    releaseWakeLock();
    const sessions=benchmarkCycleSessions(),volume=bellTestVolumeStatus(),ready=sessions>=28&&volume.complete;
    const settingRow=(id,title,detail='',disabled=false)=>id==='btnExperimentalFormat'?'':'<button id="'+id+'" class="settings-link" '+(disabled?'disabled':'')+'><span><strong>'+title+'</strong>'+(detail?'<small>'+escapeHTML(detail)+'</small>':'')+'</span><span aria-hidden="true">›</span></button>';

    openModal({title:'Options',text:'Make room for your practice.',bodyHTML:'<div class="options-groups"><section><h3>Practice</h3><label class="settings-duration" for="circuitMinutes"><span>Circuit duration<small>For your next kettlebell practice</small></span><select id="circuitMinutes">'+[15,20,25,30].map(n=>'<option value="'+n+'" '+(getCircuitMinutes()===n?'selected':'')+'>'+n+' minutes</option>').join('')+'</select></label><label class="settings-duration" for="finisherMinutes"><span>Finisher duration<small>For Ballistic Push, Ballistic Pull and Loaded Carry</small></span><select id="finisherMinutes">'+[6,8,10].map(n=>'<option value="'+n+'" '+(getFinisherMinutes()===n?'selected':'')+'>'+n+' minutes</option>').join('')+'</select></label><p class="small">Rest is included. When two areas are rated 3 or higher, the circuit stays at 20 minutes or less.</p>'+settingRow('btnTrainingStyle','Training style',getTrainingStyle()==='capacity'?'Path of Hypertrophy: 6–12 reps per exercise':'Path of Strength: 3–5 reps per exercise')+settingRow('btnExperimentalFormat','Experimental practice format',practiceFormatSummary())+'</section><section><h3>Progress</h3><div class="settings-bell"><span>Current bell</span><strong>'+getCurrentBellKg()+' <small>kg</small></strong><p class="small">Double-bell lifts use 2 × this weight.</p></div>'+heaviestBellControl()+settingRow('btnBellTest','Bell Test',getCandidateBellKg()===null?'Highest testable step':ready?'Available when you feel ready':sessions+' of 28 strength-training days · '+volume.completeCount+' of 6 volume checks')+settingRow('btnBellTestHistory','Test history')+settingRow('btnMonthly','Monthly check-in')+settingRow('btnLogbook','Practice logbook')+settingRow('btnStartCalibration','Starting bell calibration','Confirm your starting weight')+'</section><section><h3>App</h3>'+settingRow('btnReminders','Reminders','Choose when PoS gently checks in')+settingRow('btnProgramGuide','Program guide')+settingRow('btnBackup','Backup & restore','Keep a copy of your practice')+settingRow('btnSafetyNotice','Safety & responsibility')+'</section></div>',actionsHTML:'<button id="btnModeCancel" class="btn primary">Close</button>'});
    document.getElementById('circuitMinutes').onchange=e=>localStorage.setItem(CIRCUIT_MINUTES_KEY,e.target.value);
    document.getElementById('finisherMinutes').onchange=e=>localStorage.setItem(FINISHER_MINUTES_KEY,e.target.value);

    bindHeaviestBell();
    document.getElementById('btnTrainingStyle').onclick=openTrainingStyleSettings;
    document.getElementById('btnExperimentalFormat')?.addEventListener('click',()=>{});
    document.getElementById('btnMonthly').onclick=openMonthlyCheckin;
    document.getElementById('btnLogbook').onclick=()=>openLogbook();
    document.getElementById('btnBackup').onclick=openBackupSettings;
    document.getElementById('btnStartCalibration').onclick=openStartCalibration;
    document.getElementById('btnBellTest').onclick=openBellTestOverview;
    document.getElementById('btnBellTestHistory').onclick=openBellTestHistory;
    document.getElementById('btnReminders').onclick=openReminderSettings;
    document.getElementById('btnProgramGuide').onclick=()=>showProgramIntroduction(true);
    document.getElementById('btnSafetyNotice').onclick=()=>showSafetyNotice(true);
    document.getElementById('btnModeCancel').onclick=()=>{closeModal();boot();};
  }

  // -------------------------
  // Main button
  // -------------------------
  btnMain.addEventListener('click', (e) => {
    if(appModal && appModal.classList.contains("show")) return;
    openPracticeModeSelector();
  });

  // Reset button (confirm)
  btnReset.addEventListener('click', () => {
    openModal({
      title: "Program reset",
      text: "This deletes your training history, daily and monthly check-ins, and settings from this device. You will start again at setup.",
      bodyHTML: "",
      actionsHTML: `
        <button id="btnDoReset" class="btn danger">Reset</button>
        <button id="btnCancelReset" class="btn">Cancel</button>
      `
    });

    document.getElementById("btnCancelReset").addEventListener("click", () => closeModal());

    // 2-tap safety
    const btn = document.getElementById("btnDoReset");
    let armed = false;
    btn.textContent = "Reset program";
    btn.classList.remove("danger");
    btn.classList.add("mid");

    btn.addEventListener("click", () => {
      if(!armed){
        armed = true;
        btn.textContent = "Confirm reset";
        btn.classList.remove("mid");
        btn.classList.add("danger");
        return;
      }
      pauseAllTimers();
      programStorage.clear();
      syncWidget();
      closeModal();
      boot();
    });
  });

  function syncRunningTimers(){
    Object.values(timers).forEach(t => {
      try{ if(t && t.running && typeof t.sync === "function") t.sync(); }catch{}
    });
  }

  // Visibility: sync timers and re-request wakelock only if a wakelock-eligible timer is running
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState !== 'visible') return;
    syncRunningTimers();
    // Only if circuit/carry/breathing running
    const eligibleRunning = (timers.circuit && timers.circuit.running) || (timers.carry && timers.carry.running) || (timers.finisher && timers.finisher.running) || (timers.breathing && timers.breathing.running);
    if(eligibleRunning) requestWakeLock();
  });

  window.addEventListener("pageshow", () => {
    syncRunningTimers();
    setInstallButtonVisible(deferredInstallPrompt || isIosLike());
  });

  function recordWidgetCompletion(kind){
    localStorage.setItem(kind === "training" ? "wotb_last_training_v1" : "wotb_last_recovery_v1", String(Date.now()));
    syncWidget();
  }
  function syncWidget(){
    syncReminders();refreshReminderPermission();
    renderPracticeCount();renderMonthlyPrompt();
    if(!window.BellWidget) return;
    try {
      BellWidget.updateState(JSON.stringify({
        practiceSessions: practiceRecords().map(r=>({id:r.id,at:r.completedAt,kind:r.kind})),
        lastTraining: Number(localStorage.getItem("wotb_last_training_v1")) || 0,
        lastRecovery: Number(localStorage.getItem("wotb_last_recovery_v1")) || 0,
        hasEarlierSessions: (loadTrainCount().n || 0) > 0 || loadBenchmarkHistory().length > 0
      }));
    } catch(e) { /* Widget failure must not prevent training. */ }
  }
  window.syncBellWidget = ()=>{syncWidget();maybeOpeningScreen();};
  // Keep widget practice status current while the app stays open.
  setInterval(syncWidget, 60000);
  document.addEventListener("visibilitychange", () => { if(!document.hidden){syncWidget();maybeOpeningScreen();} });

  const LOGBOOK_KEY='wotb_logbook_v1';
  function sessionIdentity(a){
    if(!a.id)a.id='practice-'+Date.now()+'-'+Math.random().toString(36).slice(2);
    if(!Number.isFinite(a.bellKg))a.bellKg=getCurrentBellKg();
    if(!a.setCounts)a.setCounts={};
    if(!a.repCounts)a.repCounts={};
    if(!a.repEntries)a.repEntries={};
    return a;
  }
  function setCountValue(a,key){return Object.hasOwn(a.setCounts||{},key)?a.setCounts[key]:null;}
  function repCountValue(a,key){return Object.hasOwn(a.repCounts||{},key)?a.repCounts[key]:null;}
  function recordedSetReps(a,key){const entries=a.repEntries?.[key];return Array.isArray(entries)?entries.filter(Number.isInteger):undefined;}
  function repsLabel(count){return count==null?'Reps not recorded':count+(count===1?' rep':' reps');}
  function setsLabel(count){return count===null?'— sets':count+(count===1?' set':' sets');}
  function progressWeight(r,ex){
    if((r.modality||'kettlebell')==='bodyweight')return null;
    if((r.modality||'kettlebell')==='kettlebell'&&Object.hasOwn(ex,'loadKg'))return Number.isFinite(ex.loadKg)&&ex.loadKg>=0?ex.loadKg:null;
    const v=r.modality==='barbell'?ex.equipment?.weight:r.bellKg;
    return v!==''&&v!=null&&Number.isFinite(Number(v))&&Number(v)>0?Number(v):null;
  }
  function exerciseProgress(r,ex){
    const modality=r.modality||'kettlebell';
    // A new load is a milestone, never a rep-volume comparison across weights.
    if(modality==='kettlebell'&&Number.isInteger(ex.reps)&&ex.reps>0){
      const weight=progressWeight(r,ex);
      const earlier=readLogbook().filter(old=>old.kind==='training'&&old.id!==r.id&&old.completedAt<r.completedAt&&(old.modality||'kettlebell')==='kettlebell').flatMap(old=>(old.exercises||[]).filter(e=>e.name===ex.name&&!!e.optional===!!ex.optional&&(e.bells||1)===(ex.bells||1)&&Number.isInteger(e.reps)&&e.reps>0).map(e=>progressWeight(old,e))).filter(w=>w!==null);
      if(weight!==null&&earlier.length&&earlier.every(w=>w<weight))return 'First recorded reps with '+((ex.bells||1)===2?'2 × ':'')+weight+' kg. A new weight milestone.';
    }
    const previous=readLogbook().filter(old=>old.kind==='training'&&old.id!==r.id&&old.completedAt<(r.completedAt||Date.now()+1)&&(old.modality||'kettlebell')===modality).sort((a,b)=>b.completedAt-a.completedAt).map(old=>({record:old,exercise:old.exercises.find(e=>e.name===ex.name&&!!e.optional===!!ex.optional)})).find(x=>x.exercise);
    if(!previous)return '';
    const old=previous.record,oe=previous.exercise,w=progressWeight(r,ex),ow=progressWeight(old,oe);
    if(!Number.isInteger(ex.reps)||!Number.isInteger(oe.reps))return '';
    const sameLoad=modality==='bodyweight'||(w!==null&&w===ow&&(modality!=='kettlebell'||(ex.bells||1)===(oe.bells||1)));
    const sameFormat=r.focus===old.focus&&(r.practiceFormat||'standard')===(old.practiceFormat||'standard')&&r.circuitSeconds===old.circuitSeconds&&ex.prescription===oe.prescription;
    return sameLoad&&sameFormat&&ex.reps>oe.reps?'You recorded '+(ex.reps-oe.reps)+' more '+(ex.reps-oe.reps===1?'rep':'reps')+' with the same '+(modality==='bodyweight'?'exercise and session format.':'weight and session format.') : '';
  }
  function positiveProgress(r){return (r?.exercises||[]).map(ex=>{const text=exerciseProgress(r,ex);return text?'<p class="small exercise-progress"><strong>'+escapeHTML(ex.name)+'</strong> · '+escapeHTML(text)+'</p>':'';}).join('');}
  function repRange(a,key,style=a.trainingStyle||'strength'){
    if(a.phase==='BELL_TEST'){
      const item=a.session?.circuit?.[Number(key.split(':')[1])];
      return {min:0,max:Math.max(1,Number(item?.testMax)||1)};
    }
    if(key==='finisher')return {min:5,max:20};
    if(a.modality==='barbell')return {min:3,max:5};
    if(key==='getup')return {min:1,max:1};
    const item=key==='accessory'?null:a.session?.circuit?.[Number(key.split(':')[1])];
    const prescription=key==='accessory'?formatExtraPrescription(a.session.optionalBase||a.session.optional):formatPrescription(item,style);
    const range=prescription.match(/(\d+)[-–](\d+)/);if(range)return {min:Number(range[1]),max:Number(range[2])};
    const fixed=prescription.match(/(\d+) reps/);return fixed?{min:Number(fixed[1]),max:Number(fixed[1])}:{min:3,max:5};
  }
  function validStoredSet(a, key, n) {
    if (n === null) return true;
    if (!Number.isInteger(n)) return false;
    const {min,max} = repRange(a,key);
    if (n >= min && n <= max) return true;
    if (a.phase !== 'TRAINING' || a.modality === 'barbell' || !/^circuit:\d+$/.test(key)) return false;
    const other = repRange(a,key,a.trainingStyle === 'capacity' || a.trainingStyle === 'hypertrophy' ? 'strength' : 'capacity');
    return n >= other.min && n <= other.max;
  }
  function circuitPrescription(item,a){return isEmomCapacity(a)?'20s quality reps':formatPrescription(item,a.trainingStyle||'strength');}
  function repTotal(entries){const filled=entries.filter(Number.isInteger);return filled.length?filled.reduce((sum,n)=>sum+n,0):null;}
  function editableRepEntries(a,key){
    const saved=a.repEntries?.[key]||[];
    if(key==='finisher'){
      const uniform=saved.length===a.session.finisher.minutes&&saved.every(n=>n===saved[0]);
      return [uniform?saved[0]:null];
    }
    if(a.phase==='BELL_TEST')return Array.from({length:3},(_,i)=>saved[i]??null);
    return saved.length?[...saved]:[null];
  }
  function repSetRows(a,key,name){
    const range=repRange(a,key),test=a.phase==='BELL_TEST',entries=editableRepEntries(a,key);
    if(key==='finisher'){
      const n=entries[0],saved=a.repEntries?.finisher;
      const earlier=n==null&&saved?.some(Number.isInteger)?'<small>Saved rounds: '+formatFinisherReps(saved)+'. Entering a number replaces these rounds.</small>':'';
      return '<div class="rep-set" data-set="0"><label for="finisherReps">Reps per round</label>'+
        '<button class="btn" data-step="-1" aria-label="Fewer reps per round" '+(n===range.min?'disabled':'')+'>−</button>'+
        '<input id="finisherReps" type="number" inputmode="numeric" min="'+range.min+'" max="'+range.max+'" step="1" placeholder="—" value="'+(n??'')+'">'+
        '<button class="btn" data-step="1" aria-label="More reps per round" '+(n===range.max?'disabled':'')+'>+</button></div>'+earlier;
    }
    return entries.map((n,i)=>{
      // A previously recorded set can be outside the newly selected style's range.
      if (Number.isInteger(n) && (n < range.min || n > range.max)) {
        return '<div class="rep-set" data-set="'+i+'"><span class="small">Set '+(i+1)+' · '+n+' reps recorded</span><button class="btn" data-clear-set>Clear set</button>'+
          (i === 0 ? '<button class="btn add-set" data-add-set>Add new set</button>' : '<button class="btn remove-set" data-remove-set>×</button>')+'</div>';
      }
      return '<div class="rep-set" data-set="'+i+'"><span class="small set-number">'+(test?'Round ': '')+(i+1)+(test&&i===2?' (optional)':'')+'</span><button class="btn" data-step="-1" aria-label="Fewer reps, set '+(i+1)+'" '+(n===range.min?'disabled':'')+'>−</button><input type="number" inputmode="numeric" min="'+range.min+'" max="'+range.max+'" step="1" placeholder="—" value="'+(n??'')+'" aria-label="'+escapeHTML(name)+' set '+(i+1)+' reps"><button class="btn" data-step="1" aria-label="More reps, set '+(i+1)+'" '+(n===range.max?'disabled':'')+'>+</button>'+(test?'':(i===0?'<button class="btn add-set" data-add-set>Add new set</button>':'<button class="btn remove-set" data-remove-set aria-label="Remove set '+(i+1)+'">×</button>'))+'</div>';
    }).join('');
  }
  const EXERCISE_LOADS_KEY='pos_exercise_loads_v1';
  function validExerciseLoad(v){return v&&['default','bw','custom'].includes(v.mode)&&Number.isFinite(v.kg)&&v.kg>=0&&v.kg<=200&&(v.mode==='bw'?v.kg===0:v.kg>0);}
  function exerciseLoad(a,key,name){
    if(a.exerciseLoads?.[key])return a.exerciseLoads[key];
    const pref=(loadJSON(EXERCISE_LOADS_KEY)||{})[name];
    return pref?.mode==='bw'?{mode:'bw',kg:0}:pref?.mode==='custom'&&validExerciseLoad(pref)?{...pref}:{mode:'default',kg:a.bellKg};
  }
  function loadLabel(a,key,name){const v=exerciseLoad(a,key,name),double=DOUBLE_BELL_EXERCISES.has(name);return v.mode==='bw'?'BW':(double?'2 × ':'')+v.kg+' kg'+(v.mode==='default'?' · Default':'');}
  function bindExerciseLoads(id){leftCard.querySelectorAll('[data-exercise-load]').forEach(btn=>btn.onclick=()=>{
    const a=loadActive();if(!a||a.id!==id)return;const key=btn.dataset.exerciseLoad,name=btn.dataset.loadName,v=exerciseLoad(a,key,name);
    openModal({title:'Exercise weight',text:escapeHTML(name),bodyHTML:'<label class="cal-weight">Load<select id="exerciseLoadMode"><option value="default">Default bell ('+a.bellKg+' kg)</option><option value="bw">Bodyweight</option><option value="custom">Other weight…</option></select></label><label class="cal-weight" id="exerciseLoadCustom">Weight per bell (kg)<input id="exerciseLoadKg" type="number" inputmode="decimal" min="0.5" max="200" step="0.5" value="'+(v.kg||a.bellKg)+'"></label><p class="small load-help">Applies to all recorded sets of this exercise in this session. Your choice is remembered for next time. Default follows this session’s bell.</p><p id="exerciseLoadError" role="alert"></p>',actionsHTML:'<button id="cancelExerciseLoad" class="btn">Cancel</button><button id="saveExerciseLoad" class="btn primary">Save</button>'});
    const mode=document.getElementById('exerciseLoadMode'),kg=document.getElementById('exerciseLoadKg');mode.value=v.mode;const update=()=>{document.getElementById('exerciseLoadCustom').hidden=mode.value!=='custom';};mode.onchange=update;update();
    document.getElementById('cancelExerciseLoad').onclick=closeModal;
    document.getElementById('saveExerciseLoad').onclick=()=>{const value={mode:mode.value,kg:mode.value==='bw'?0:mode.value==='default'?a.bellKg:Number(kg.value)};if(!validExerciseLoad(value)){document.getElementById('exerciseLoadError').textContent='Enter a weight above 0 and up to 200 kg.';return;}const current=loadActive();if(!current||current.id!==id){closeModal();return;}current.exerciseLoads={...current.exerciseLoads,[key]:value};saveActive(current);const prefs=loadJSON(EXERCISE_LOADS_KEY)||{};prefs[name]=value;saveJSON(EXERCISE_LOADS_KEY,prefs);btn.textContent=loadLabel(current,key,name)+' ▾';closeModal();};
  });}
  function setCounter(a,key,name){
    if(a.phase==='BELL_TEST')return '<div class="rep-counter" data-rep-counter="'+key+'" data-rep-name="'+escapeHTML(name)+'"><div data-set-rows>'+repSetRows(a,key,name)+'</div><span class="small" data-reps aria-live="polite">'+(repCountValue(a,key)==null?'— reps':repsLabel(repCountValue(a,key)))+'</span></div>';
    const kb=!a.modality||a.modality==='kettlebell';
    if(kb&&!a.exerciseLoads?.[key]){a.exerciseLoads={...a.exerciseLoads,[key]:exerciseLoad(a,key,name)};saveActive(a);}
    const loadControl=kb?'<button class="btn exercise-load" data-exercise-load="'+key+'" data-load-name="'+escapeHTML(name)+'" aria-label="Weight for '+escapeHTML(name)+'">'+loadLabel(a,key,name)+' ▾</button>':'';
    if(isEmomCapacity(a)){const sets=setCountValue(a,key)||0;return loadControl+'<div class="set-counter" data-emom-set-counter="'+key+'"><span class="small">Quality intervals</span><button class="btn" data-emom-set-step="-1" aria-label="One fewer quality interval" '+(sets===0?'disabled':'')+'>−</button><strong data-emom-set-value>'+sets+'</strong><button class="btn" data-emom-set-step="1" aria-label="One more quality interval">+</button></div>';}
    return loadControl+'<div class="rep-counter" data-rep-counter="'+key+'" data-rep-name="'+escapeHTML(name)+'"><div data-set-rows>'+repSetRows(a,key,name)+'</div><span class="small" data-reps aria-live="polite">'+(repCountValue(a,key)==null?'— reps':repsLabel(repCountValue(a,key)))+'</span></div>';
  }
  function getUpCounter(a){
    const key='getup',name='Get-Up';
    if(!a.exerciseLoads?.[key]){a.exerciseLoads={...a.exerciseLoads,[key]:exerciseLoad(a,key,name)};saveActive(a);}
    const sets=setCountValue(a,key)||0;
    return '<button class="btn exercise-load" data-exercise-load="'+key+'" data-load-name="Get-Up" aria-label="Weight for Get-Up">'+loadLabel(a,key,name)+' ▾</button><div class="rep-counter" data-getup-counter><div class="rep-set"><label for="getupSets" class="small">Sets</label><button class="btn" data-getup-step="-1" aria-label="Fewer Get-Up sets" '+(sets===0?'disabled':'')+'>−</button><input id="getupSets" data-getup-value type="number" inputmode="numeric" min="3" max="5" step="1" placeholder="—" value="'+(sets||'')+'"><button class="btn" data-getup-step="1" aria-label="More Get-Up sets" '+(sets>=5?'disabled':'')+'>+</button></div><span class="small">3–5 sets · Each set = 1 left + 1 right</span></div>';
  }
  function bindGetUpCounter(id){
    const row=leftCard.querySelector('[data-getup-counter]');
    if(!row)return;
    const input=row.querySelector('[data-getup-value]');
    const minus=row.querySelector('[data-getup-step="-1"]'),plus=row.querySelector('[data-getup-step="1"]');
    function update(step){
      const active=loadActive();
      if(!active||active.id!==id)return;
      const previous=setCountValue(active,'getup')||0;
      let sets=input.valueAsNumber;
      if(step>0)sets=Math.min(5,Math.max(3,previous+1));
      else if(step<0)sets=previous<=3?0:Math.min(5,previous-1);
      else if(input.value===''&&!input.validity.badInput)sets=0;
      if(sets!==0&&(!Number.isInteger(sets)||sets<3||sets>5)){
        input.value=previous||'';
        return;
      }
      active.setCounts.getup=sets;active.repCounts.getup=sets;
      active.repEntries.getup=Array(sets).fill(1);
      saveActive(active);
      if(active.completionRecorded)writePracticeLog(active);
      input.value=sets||'';
      minus.disabled=sets===0;plus.disabled=sets>=5;
    }
    input.onchange=()=>update(0);
    minus.onclick=()=>update(-1);
    plus.onclick=()=>update(1);
  }
  function bindSetCounters(id){
    leftCard.querySelectorAll('[data-rep-counter]').forEach(row=>{
      const key=row.dataset.repCounter;
      const current=()=>{const a=loadActive();return a?.id===id?sessionIdentity(a):null;};
      const save=(a,inputEntries)=>{
        const entries=key==='finisher'?Array(a.session.finisher.minutes).fill(inputEntries[0]):inputEntries;
        const total=repTotal(entries);if(total>9999||entries.length>3333)return false;a.repEntries[key]=entries;a.repCounts[key]=total;a.setCounts[key]=entries.filter(Number.isInteger).length;try{saveActive(a);if(a.completionRecorded)writePracticeLog(a);}catch(e){showDataMessage('Could not save','Your device storage may be full. Export a backup before clearing any app data.');return false;}row.querySelector('[data-reps]').textContent=total==null?'— reps':repsLabel(total);return true;};
      const redraw=a=>{row.querySelector('[data-set-rows]').innerHTML=repSetRows(a,key,row.dataset.repName);};
      row.addEventListener('change',e=>{
        if(!e.target.matches('input'))return;const a=current();if(!a)return;
        const entries=editableRepEntries(a,key),i=Number(e.target.closest('[data-set]').dataset.set),range=repRange(a,key),n=e.target.value===''?null:Number(e.target.value);
        if(n!==null&&(!Number.isInteger(n)||n<range.min||n>range.max)){e.target.value=entries[i]??'';return;}
        entries[i]=n;if(save(a,entries)){if(key==='finisher')row.querySelector('[data-set-rows] small')?.remove();const line=e.target.closest('[data-set]');line.querySelector('[data-step="-1"]').disabled=n===range.min;line.querySelector('[data-step="1"]').disabled=n===range.max;if(a.phase==='BELL_TEST')updateBellTestProgress(a);}
      });
      row.addEventListener('click',e=>{
        const btn=e.target.closest('button');if(!btn)return;const a=current();if(!a)return;
        const entries=editableRepEntries(a,key),i=Number(btn.closest('[data-set]').dataset.set),range=repRange(a,key);
        if(btn.hasAttribute('data-add-set')){const blank=entries.indexOf(null);if(blank>=0){row.querySelector('[data-set="'+blank+'"] input')?.focus();return;}entries.push(null);}
        else if(btn.hasAttribute('data-clear-set'))entries[i]=null;
        else if(btn.hasAttribute('data-remove-set'))entries.splice(i,1);
        else if(btn.hasAttribute('data-step'))entries[i]=entries[i]==null?range.min:Math.max(range.min,Math.min(range.max,entries[i]+Number(btn.dataset.step)));
        else return;
        if(save(a,entries)){redraw(a);if(a.phase==='BELL_TEST')updateBellTestProgress(a);}
      });
    });
  }
  function bindEmomSetCounters(id){leftCard.querySelectorAll('[data-emom-set-counter]').forEach(row=>row.onclick=e=>{
    const button=e.target.closest('[data-emom-set-step]');if(!button)return;
    const a=loadActive(),key=row.dataset.emomSetCounter;if(!a||a.id!==id||!isEmomCapacity(a))return;
    const next=Math.max(0,Math.min(99,(setCountValue(a,key)||0)+Number(button.dataset.emomSetStep)));
    a.setCounts[key]=next;delete a.repCounts[key];delete a.repEntries[key];saveActive(a);if(a.completionRecorded)writePracticeLog(a);
    row.querySelector('[data-emom-set-value]').textContent=next;row.querySelector('[data-emom-set-step="-1"]').disabled=next===0;
  });}
  function readLogbook(){const records=loadJSON(LOGBOOK_KEY);return Array.isArray(records)?records:[];}
  function writePracticeLog(a){
    sessionIdentity(a);
    const training=a.mode==='FULL'||a.mode==='MINI';
    const plannedCircuitSeconds=training&&Number.isFinite(a.circuitSeconds)?a.circuitSeconds:null,remainingCircuitSeconds=plannedCircuitSeconds===null?null:Math.max(0,Math.min(plannedCircuitSeconds,Number.isFinite(a.timers?.circuitLeft)?a.timers.circuitLeft:plannedCircuitSeconds)),actualCircuitSeconds=plannedCircuitSeconds===null?null:plannedCircuitSeconds-remainingCircuitSeconds;
    const record={id:a.id,day:a.day,completedAt:a.completedAt||Date.now(),kind:training?'training':a.mode==='ZONE2'?'zone2':a.mode==='WALK'?'walking':'recovery',focus:training?(a.trainingStyle||'strength'):null,practiceFormat:training?(a.practiceFormat||'standard'):null,bellKg:training?a.bellKg:null,circuitSeconds:plannedCircuitSeconds,...(actualCircuitSeconds===null?{}:{durationSeconds:actualCircuitSeconds,remainingSeconds:remainingCircuitSeconds}),exercises:[]};
    if(training){
      record.exercises=a.session.circuit.map((item,i)=>({name:item.exercise,...(a.exerciseLoads?.['circuit:'+i]?{loadKg:a.exerciseLoads['circuit:'+i].kg}:{}),sets:setCountValue(a,'circuit:'+i),reps:repCountValue(a,'circuit:'+i),setReps:recordedSetReps(a,'circuit:'+i),prescription:circuitPrescription(item,a),bells:DOUBLE_BELL_EXERCISES.has(item.baseExercise||item.exercise)?2:1}));
      if(a.session.optional)record.exercises.push({name:a.session.optional,...(a.exerciseLoads?.accessory?{loadKg:a.exerciseLoads.accessory.kg}:{}),sets:setCountValue(a,'accessory'),reps:repCountValue(a,'accessory'),setReps:recordedSetReps(a,'accessory'),prescription:formatExtraPrescription(a.session.optionalBase||a.session.optional),optional:true});
      {const sets=setCountValue(a,'getup')||0;if(sets>0)record.exercises.push({name:'Get-Up',...(a.exerciseLoads?.getup?{loadKg:a.exerciseLoads.getup.kg}:{}),sets,reps:sets,setReps:Array.from({length:sets},()=>1),prescription:'1 + 1 per side',bells:1});}
    }
    if(training&&(a.mode==='FULL'||a.extrasChoicePending||a.extrasAccepted||a.carryStatus)&&(!a.modality||a.modality==='kettlebell')&&a.session.carry&&a.session.carryBase!=='Get-Up'){record.carry={name:a.session.carry,status:a.carryStatus||'pending',durationSeconds:Math.max(0,Math.min(DUR.carrySec,DUR.carrySec-(a.timers?.carryLeft??DUR.carrySec)))};}
    if(training&&a.session.finisher){const f=a.session.finisher,total=f.minutes*60,left=Math.max(0,Math.min(total,a.timers?.finisherLeft??total));record.finisher={kind:f.kind,name:f.name,status:a.finisherStatus||'pending',minutes:f.minutes,durationSeconds:total-left,...(f.kind==='carry'?{}:{loadKg:exerciseLoad(a,'finisher',f.name).kg,setReps:Array.from({length:f.minutes},(_,i)=>a.repEntries?.finisher?.[i]??null)})};}
    if(a.mode==='ZONE2'){record.durationSeconds=a.durationSeconds;record.activity=a.activity;record.manualEntry=!!a.manualEntry;}
    if(validRecoveryRatings(a.recoveryRatings))record.recoveryRatings={...a.recoveryRatings};
    if(a.supplemental)record.supplemental=true;
    if(record.kind==='recovery'&&validRecoveryRoutine(a.recoveryRoutine))record.recoveryRoutine=a.recoveryRoutine;
    if(record.kind==='recovery'&&a.mobilityPlan&&MOBILITY_PLANS[a.mobilityPlan])record.mobilityPlan=a.mobilityPlan;
    record.modality=a.modality||'kettlebell';record.variant=a.session?.variant||null;
    if(training&&Number.isInteger(a.session?.kbCycleStep))record.kbCycleStep=a.session.kbCycleStep;
    if(training&&record.modality!=='kettlebell'){
      record.bellKg=null;record.circuitSeconds=a.circuitSeconds;
      record.exercises=a.session.circuit.map((item,i)=>({name:item.exercise,sets:setCountValue(a,'circuit:'+i),reps:repCountValue(a,'circuit:'+i),prescription:record.modality==='barbell'?'3 sets × 3–5 reps':formatPrescription(item,a.trainingStyle),equipment:a.equipment?.[item.exercise]||null}));
    }
    const records=readLogbook(),index=records.findIndex(r=>r.id===a.id);
    const previousFinisher = records[index]?.finisher;
    if (previousFinisher?.status === 'completed') {
      record.finisher = previousFinisher;
    } else if (record.finisher?.status === 'completed') {
      record.finisher.completedAt = Date.now();
    }
    if(index>=0&&records[index].feeling)record.feeling=records[index].feeling;
    if(index>=0&&typeof records[index].note==='string'&&records[index].note)record.note=records[index].note;
    if(index<0)records.push(record);else records[index]=record;
    saveJSON(LOGBOOK_KEY,records);syncReminders();
  }
  function openLogbook(page=0){
    const logged=readLogbook(),tests=loadBenchmarkHistory().filter(t=>!logged.some(r=>r.kind==='bell-test'&&r.testDate===t.date)).map(t=>({id:'test-'+t.date,completedAt:t.date,kind:'bell-test',bellKg:t.candidateBellKg||t.bellKg,score:t.score,mastered:t.mastered,exercises:[]}));
    const records=readLogbook().concat(tests).sort((a,b)=>b.completedAt-a.completedAt);
    const start=page*15,shown=records.slice(start,start+15);
    const body=shown.map(r=>{
      const title=r.kind==='zone2'?'Zone 2':r.kind==='training'?'Training':r.kind==='walking'?'Walking':r.kind==='bell-test'?'Bell Test':'Active Recovery';
      const styleLabel=['capacity','hypertrophy'].includes(r.focus)?'Path of Hypertrophy':'Path of Strength',formatLabel=Number.isFinite(r.durationSeconds)&&Number.isFinite(r.circuitSeconds)?fmt(r.durationSeconds)+(r.durationSeconds<r.circuitSeconds?' of '+fmt(r.circuitSeconds):''):r.practiceFormat==='emom'?'PoS EMOM · '+r.circuitSeconds/60+' min':r.practiceFormat==='sets'?'Set-guided · no timer':r.circuitSeconds/60+' min';
      const detail=r.kind==='zone2'?escapeHTML(r.activity)+' · '+r.durationSeconds/60+' min'+(r.supplemental?' · Additional session':''):r.kind==='training'&&r.modality&&r.modality!=='kettlebell'?MODALITY_LABEL[r.modality]+' '+escapeHTML(variantLabel(r.modality,r.variant||''))+' · '+(r.modality==='barbell'?'3 × 3–5 reps':styleLabel+' · 20 min'):r.kind==='training'?styleLabel+' · '+formatLabel+' · Bell: '+r.bellKg+' kg':r.kind==='bell-test'?pathName(r.trainingStyle)+' · '+r.bellKg+' kg · '+r.score+'%'+(r.mastered?' · Passed':''):r.kind==='recovery'?(r.mobilityPlan?MOBILITY_PLANS[r.mobilityPlan]?.title:escapeHTML(recoveryRoutineLabel(r.recoveryRoutine))):'';
      const finisher=r.finisher?'<div class="log-exercise"><strong>'+escapeHTML(finisherKindLabel(r.finisher.kind))+' · '+escapeHTML(r.finisher.name)+'</strong><div class="small">'+(r.finisher.status==='completed'?'Completed · ':r.finisher.status==='skipped'?'Skipped':'Not finished · ')+fmt(r.finisher.durationSeconds||0)+(Number.isFinite(r.finisher.loadKg)?' · '+r.finisher.loadKg+' kg':'')+(r.finisher.setReps?.some(Number.isInteger)?' · '+escapeHTML(formatFinisherReps(r.finisher.setReps)):'')+'</div></div>':'';
      return '<details class="log-entry"><summary><strong>'+title+'</strong><br><span class="small">'+escapeHTML(new Date(r.completedAt).toLocaleString('en-GB'))+'</span></summary><p class="small">'+detail+'</p>'+(validRecoveryRatings(r.recoveryRatings)?'<p class="small">Check-in · '+recoveryRatingsText(r.recoveryRatings)+'</p>':'')+feelingControls(r)+r.exercises.map(ex=>'<div class="log-exercise"><strong>'+escapeHTML(ex.name)+'</strong><div class="small">'+(ex.optional?'Optional · ':'')+escapeHTML(ex.prescription||'')+(ex.equipment?' · '+escapeHTML(ex.equipment.weight??'—')+' kg · Bench: '+escapeHTML(ex.equipment.bench||'—')+' · Rack: '+escapeHTML(ex.equipment.rack||'—'):'')+(Object.hasOwn(ex,'loadKg')?' · '+(ex.loadKg===0?'BW':(ex.bells===2?'2 × ':'')+ex.loadKg+' kg'):(ex.bells===2?' · 2 × '+r.bellKg+' kg':''))+'</div><div>'+(ex.reps!=null?repsLabel(ex.reps):Number.isInteger(ex.sets)?setsLabel(ex.sets)+' (legacy; reps not recorded)':'Reps not recorded')+'</div>'+(exerciseProgress(r,ex)?'<p class="small exercise-progress">'+escapeHTML(exerciseProgress(r,ex))+'</p>':'')+'</div>').join('')+(r.carry?'<div class="log-exercise"><strong>'+escapeHTML(r.carry.name)+'</strong><div class="small">Loaded carry · '+(r.carry.status==='completed'?'Completed · '+fmt(r.carry.durationSeconds):r.carry.status==='skipped'?'Skipped':'Not finished')+'</div></div>':'')+finisher+'</details>';
    }).join('');
    openModal({title:'Training logbook',text:records.length+' recorded sessions. Rep counts are optional. For unilateral exercises, record reps per side after completing both sides. Legacy set counts are not converted. Comparisons describe logged work, not measured strength gains.',bodyHTML:body||'<p>No sessions recorded yet. New practices will appear here; previous Bell Tests remain available.</p>',actionsHTML:(page>0?'<button id="logPrevious" class="btn">Newer</button>':'')+(start+15<records.length?'<button id="logNext" class="btn">Older</button>':'')+'<button id="logClose" class="btn">Back</button>'});
    bindFeelings(document.getElementById('modalBody'));
    const previous=document.getElementById('logPrevious'),next=document.getElementById('logNext');if(previous)previous.onclick=()=>openLogbook(page-1);if(next)next.onclick=()=>openLogbook(page+1);document.getElementById('logClose').onclick=openPracticeModeSelector;
  }
  function showDataMessage(title,text){openModal({title,text:escapeHTML(text),actionsHTML:'<button id="dataDone" class="btn">Back</button>'});document.getElementById('dataDone').onclick=openBackupSettings;}
  function createBackup(){syncWidget();return JSON.stringify({app:'way-of-the-bell',schema:1,createdAt:new Date().toISOString(),version:'Path Of Strength 6.0.2',data:programStorage.capture()},null,2);}
  const MAX_BACKUP_BYTES=4*1024*1024;
  function validateBackup(text){
    if(typeof text!=='string'||new Blob([text]).size>MAX_BACKUP_BYTES)throw Error('The backup is too large (maximum 4 MB).');
    let backup;try{backup=JSON.parse(text);}catch{throw Error('This file is not valid JSON.');}
    const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
    if(!plain(backup)||backup.app!=='way-of-the-bell'||backup.schema!==1||!plain(backup.data)||!Number.isFinite(Date.parse(backup.createdAt)))throw Error('This is not a supported Path Of Strength backup.');
    const safeTree=(value,depth=0)=>{
      if(depth>30)throw Error('The backup contains invalid nested data.');
      if(typeof value==='string'&&/[<>]/.test(value))throw Error('The backup contains unsupported text.');
      if(value&&typeof value==='object')for(const key of Object.keys(value)){if(['__proto__','prototype','constructor'].includes(key))throw Error('The backup contains invalid fields.');safeTree(value[key],depth+1);}
    };
    for(const [key,value]of Object.entries(backup.data)){
      if(!Object.hasOwn(programStorage.types, key)||typeof value!=='string')throw Error('The backup contains unsupported settings.');
      if(key===LS_LESSON_TODAY_KEY){if(!LESSONS.includes(value)){delete backup.data[key];delete backup.data[LS_LESSON_DAY_KEY];}continue;}
      if(key===LS_LESSON_KEY){const bag=JSON.parse(value);if(!Array.isArray(bag)||!bag.every(x=>typeof x==='string'))throw Error('Invalid lesson collection.');backup.data[key]=JSON.stringify([...new Set(bag.filter(x=>LESSONS.includes(x)))]);continue;}
      if(programStorage.types[key] !== 'text'){
        let parsed;try{parsed=JSON.parse(value);}catch{throw Error('The backup contains invalid saved data.');}safeTree(parsed);
        if(programStorage.types[key] === 'array'){if(!Array.isArray(parsed))throw Error('Invalid list in backup.');}
        else if(!plain(parsed))throw Error('Invalid saved object in backup.');
      }else safeTree(value);
    }
    const get=key=>Object.hasOwn(backup.data,key)?JSON.parse(backup.data[key]):null;
    const minutes = backup.data[FINISHER_MINUTES_KEY];
    if (minutes !== undefined && !['6', '8', '10'].includes(minutes)) throw Error('Invalid finisher duration.');
    const finisherRotation = get(FINISHER_ROTATION_KEY);
    if (finisherRotation && (![0, 1, 2].includes(finisherRotation.next) ||
        (finisherRotation.pendingName !== undefined && !finisherPool(FINISHER_KINDS[finisherRotation.next]).includes(finisherRotation.pendingName)) ||
        (finisherRotation.lastSessionId !== undefined && typeof finisherRotation.lastSessionId !== 'string'))) {
      throw Error('Invalid finisher rotation.');
    }
    const heaviest=backup.data[HEAVIEST_BELL_KEY];if(heaviest!==undefined&&(!Number.isInteger(Number(heaviest))||Number(heaviest)<4||Number(heaviest)>100))throw Error("Invalid heaviest bell setting.");
    const loads=get(EXERCISE_LOADS_KEY);if(loads&&(!plain(loads)||!Object.values(loads).every(validExerciseLoad)))throw Error('Invalid exercise weights.');
    const log=get(LOGBOOK_KEY)||[];
    const countValid=x=>x===null||(Number.isInteger(x)&&x>=0&&x<=999);
    const repsValid=x=>x===null||(Number.isInteger(x)&&x>=0&&x<=9999);
    for(const item of [...log,get(LS_ACTIVE_KEY),get(LS_DAY_KEY)]){if(item?.recoveryRatings!==undefined&&!validRecoveryRatings(item.recoveryRatings))throw Error('Invalid recovery ratings.');}
    const reminderPrefs=get(REMINDERS_KEY);if(reminderPrefs&&!['practice','extras'].every(k=>plain(reminderPrefs[k])&&typeof reminderPrefs[k].enabled==='boolean'&&typeof reminderPrefs[k].time==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(reminderPrefs[k].time)))throw Error('Invalid reminder settings.');
    const ids=new Set();
    for(const r of log){
      if(!plain(r)||typeof r.id!=='string'||ids.has(r.id)||!Number.isFinite(r.completedAt)||!['training','bell-test','walking','recovery','zone2'].includes(r.kind)||!Array.isArray(r.exercises)||!r.exercises.every(ex=>plain(ex)&&typeof ex.name==='string'&&countValid(ex.sets)&&(ex.reps===undefined||repsValid(ex.reps))&&(ex.setReps===undefined||(Array.isArray(ex.setReps)&&ex.setReps.length<=3333&&ex.setReps.every(n=>Number.isInteger(n)&&n>=0&&n<=9999)&&(!Number.isInteger(ex.reps)||ex.setReps.reduce((sum,n)=>sum+n,0)===ex.reps)))))throw Error('Invalid training logbook.');ids.add(r.id);
      if(r.exercises.some(ex=>ex.loadKg!==undefined&&(!Number.isFinite(ex.loadKg)||ex.loadKg<0||ex.loadKg>200)))throw Error('Invalid logged exercise weight.');
      if(r.recoveryRoutine!==undefined&&!validRecoveryRoutine(r.recoveryRoutine))throw Error('Invalid recovery routine.');
      if(r.finisher?.loadKg!==undefined&&(!Number.isFinite(r.finisher.loadKg)||r.finisher.loadKg<0||r.finisher.loadKg>200))throw Error('Invalid Finisher weight.');
      if(r.finisher?.completedAt !== undefined && !Number.isFinite(r.finisher.completedAt))throw Error('Invalid Finisher completion time.');
      if(r.mobilityPlan!==undefined&&!MOBILITY_PLANS[r.mobilityPlan])throw Error('Invalid mobility plan.');
      if(r.note!==undefined&&(typeof r.note!=='string'||r.note.length>500))throw Error('Invalid session note.');
      if(r.carry&&(!plain(r.carry)||typeof r.carry.name!=='string'||!['pending','completed','skipped'].includes(r.carry.status)||!Number.isFinite(r.carry.durationSeconds)||r.carry.durationSeconds<0||r.carry.durationSeconds>300))throw Error('Invalid carry record.');
      if(r.finisher&&(!plain(r.finisher)||!['carry','ballistic-pull','ballistic-push'].includes(r.finisher.kind)||typeof r.finisher.name!=='string'||!['pending','completed','skipped'].includes(r.finisher.status)||![6,7,8,9,10].includes(r.finisher.minutes)||!Number.isFinite(r.finisher.durationSeconds)||r.finisher.durationSeconds<0||r.finisher.durationSeconds>r.finisher.minutes*60||(!Array.isArray(r.finisher.setReps)||r.finisher.setReps.length>r.finisher.minutes||r.finisher.setReps.some(n=>n!==null&&(!Number.isInteger(n)||n<5||n>20)))&&r.finisher.kind!=='carry'))throw Error('Invalid Finisher record.');
      if(r.kind==='zone2'&&(!Number.isInteger(r.durationSeconds)||r.durationSeconds<60||r.durationSeconds>18000||!['Walking','Cycling','Rowing','Other'].includes(r.activity)))throw Error('Invalid Zone 2 record.');
      if(r.kind==='bell-test'&&(!Number.isFinite(r.bellKg)||!Number.isFinite(r.candidateBellKg)||!Number.isInteger(r.roundsRequired)||r.roundsRequired!==BELL_TEST_ROUNDS))throw Error('Invalid Bell Test record.');
      if(r.kind==='training'&&(r.durationSeconds!==undefined||r.remainingSeconds!==undefined)&&(!Number.isFinite(r.durationSeconds)||!Number.isFinite(r.remainingSeconds)||r.durationSeconds<0||r.remainingSeconds<0||r.durationSeconds+r.remainingSeconds!==r.circuitSeconds))throw Error('Invalid recorded circuit duration.');
      if(r.kind==='training'&&(!r.modality||r.modality==='kettlebell')){const format=r.practiceFormat||'standard',validDuration=format==='standard'?[900,1200,1500,1800].includes(r.circuitSeconds):format==='emom'?[720,1080,1440,1800].includes(r.circuitSeconds):format==='sets'&&r.circuitSeconds===null;if(!['standard','emom','sets'].includes(format)||!validDuration||!Number.isFinite(r.bellKg)||!['strength','capacity','hypertrophy'].includes(r.focus))throw Error('Invalid training details.');}
    }
    for(const key of [LS_TRAIN_COUNT_KEY,LS_PROGRESS_COUNT_KEY,LS_FULL_STREAK_KEY]){const value=get(key);if(value&&(!Number.isFinite(value.n)||value.n<0))throw Error('Invalid progress counter.');}
    const a=get(LS_ACTIVE_KEY);
    for(const a of [get(LS_ACTIVE_KEY),get(PENDING_EXTRAS_KEY)]){
    if(a){
      if(typeof a.day!=='string'||!['FULL','MINI','RECOVERY','WALK','BENCHMARK','ZONE2','BELL_TEST'].includes(a.mode)||!['TRAINING','BELL_TEST','MOBILITY','WALK','WALK_PICKER','BREATHING','BENCHMARK_ZONE2','ZONE2'].includes(a.phase)||!plain(a.timers))throw Error('Invalid active session.');
      if(a.recoveryRoutine!==undefined&&!validRecoveryRoutine(a.recoveryRoutine))throw Error('Invalid recovery routine.');
      if(a.supplemental!==undefined&&typeof a.supplemental!=='boolean')throw Error('Invalid extra session.');
      if(a.mode==='ZONE2'&&(a.phase!=='ZONE2'||!Number.isInteger(a.plannedSeconds)||a.plannedSeconds<60||a.plannedSeconds>18000||!Number.isFinite(a.timers.zone2Left)||a.timers.zone2Left<0||a.timers.zone2Left>a.plannedSeconds||!['Walking','Cycling','Rowing','Other'].includes(a.activity)))throw Error('Invalid Zone 2 session.');
      if(['TRAINING','BELL_TEST'].includes(a.phase)&&(!plain(a.session)||!Array.isArray(a.session.circuit)||!a.session.circuit.every(ex=>plain(ex)&&typeof ex.exercise==='string')))throw Error('Invalid active exercises.');
      if(a.practiceFormat!==undefined&&!['standard','emom','sets'].includes(a.practiceFormat))throw Error('Invalid active practice format.');
      if(a.practiceFormat==='emom'&&(!plain(a.emom)||a.emom.enabled!==true||![12,18,24,30].includes(a.emom.minutes)||![720,1080,1440,1800].includes(a.circuitSeconds)))throw Error('Invalid EMOM practice.');
      if(a.practiceFormat==='sets'&&a.circuitSeconds!==null)throw Error('Invalid set-guided practice.');
      if(a.exerciseLoads&&(!plain(a.exerciseLoads)||!Object.values(a.exerciseLoads).every(validExerciseLoad)))throw Error('Invalid session exercise weights.');
      if(a.repEntries&&(!plain(a.repEntries)||!Object.entries(a.repEntries).every(([key,entries])=>Array.isArray(entries)&&entries.length<=3333&&entries.every(n=>validStoredSet(a,key,n))&&repTotal(entries)===(a.repCounts?.[key]??null))))throw Error('Invalid logged rep sets.');
      if(a.repCounts&&(!plain(a.repCounts)||!Object.values(a.repCounts).every(repsValid)))throw Error('Invalid rep counts.');
      if(a.setCounts&&(!plain(a.setCounts)||!Object.values(a.setCounts).every(countValid)))throw Error('Invalid set counts.');
    }
    }
    const pending=get(PENDING_EXTRAS_KEY);if(pending&&(!pending.completionRecorded||!pending.id||!Number.isFinite(pending.completedAt)||!["FULL","MINI"].includes(pending.mode)||(pending.modality&&pending.modality!=="kettlebell")||pending.phase!=="TRAINING"))throw Error("Invalid saved accessories session.");
    const days=get(WORKDAYS_KEY);if(days&&!days.every(x=>Number.isInteger(x)&&x>=0&&x<7))throw Error('Invalid workday settings.');
    const day=get(LS_DAY_KEY);if(day&&(typeof day.day!=='string'||!['FULL','MINI','RECOVERY','WALK','ZONE2'].includes(day.modeLocked)||(day.capacityToday!==undefined&&typeof day.capacityToday!=='boolean')))throw Error('Invalid saved Recovery Gate.');
    for(const key of [LS_BENCHMARK_HISTORY_KEY,LS_CALIBRATION_HISTORY_KEY]){
      const history=get(key)||[];
      if(!history.every(r=>plain(r)&&Number.isFinite(r.date)&&r.date>0))throw Error('Invalid test or calibration history.');
    }
    const override=get(WORKDAY_OVERRIDE_KEY);if(override&&(typeof override.day!=='string'||typeof override.work!=='boolean'))throw Error('Invalid workday override.');
    const duration=backup.data[CIRCUIT_MINUTES_KEY];if(duration!==undefined&&![15,20,25,30].includes(Number(duration)))throw Error('Invalid circuit duration.');
    const rhythm=get(CAPACITY_RHYTHM_KEY);if(rhythm&&(!plain(rhythm)||typeof rhythm.enabled!=='boolean'||!Number.isInteger(rhythm.completed)||rhythm.completed<0||(rhythm.lastSessionId!==null&&rhythm.lastSessionId!==undefined&&typeof rhythm.lastSessionId!=='string')))throw Error('Invalid Hypertrophy rhythm.');
    const capacityBell=get(CAPACITY_BELL_KEY);if(capacityBell&&(!plain(capacityBell)||typeof capacityBell.enabled!=='boolean'))throw Error('Invalid Hypertrophy bell setting.');
    const practiceFormat=get(PRACTICE_FORMAT_KEY);if(practiceFormat&&(!plain(practiceFormat)||!['standard','emom','sets'].includes(practiceFormat.format)||![12,18,24,30].includes(practiceFormat.emomMinutes)))throw Error('Invalid experimental practice format.');
    const prefs=get('pos_preferences_v1');
    if(prefs){
      if(prefs.showSwap!==undefined&&typeof prefs.showSwap!=="boolean")throw Error("Invalid swap button setting.");
      const validList=list=>Array.isArray(list)&&list.length>0&&list.length<=MODALITIES.length&&new Set(list).size===list.length&&list.every(m=>MODALITIES.includes(m));
      if(!validList(prefs.workModalities))throw Error('Invalid workday modalities.');
      if(prefs.enabledModalities!==undefined&&(!validList(prefs.enabledModalities)||!prefs.workModalities.every(m=>prefs.enabledModalities.includes(m))))throw Error('Invalid enabled modalities.');
    }
    const monthly=get('pos_monthly_v1');if(monthly&&(!plain(monthly)||!Array.isArray(monthly.entries)||monthly.entries.length>1200||!Number.isFinite(monthly.deferredUntil)||!monthly.entries.every(e=>plain(e)&&/^\d{4}-(0[1-9]|1[0-2])$/.test(e.month)&&Number.isFinite(e.at)&&e.at>0&&['wentWell','barrier','plan'].every(k=>typeof e[k]==='string'&&e[k].length<=500)&&[e.weight,e.fat].every(v=>v===null||Number.isFinite(v))&&(e.weight===null||(e.weight>0&&e.weight<=500))&&(e.fat===null||(e.fat>=0&&e.fat<=100)))||new Set(monthly.entries.map(e=>e.month)).size!==monthly.entries.length))throw Error('Invalid monthly check-in.');
    if((get('wotb_logbook_v1')||[]).some(r=>r.feeling!==undefined&&!['light','good','heavy'].includes(r.feeling)))throw Error('Invalid session feeling.');
    const challenge=get('pos_challenge_v1');if(challenge&&(!plain(challenge)||!Number.isFinite(challenge.startedAt)||challenge.startedAt<=0||!Number.isFinite(challenge.endsAt)||challenge.endsAt<=challenge.startedAt||challenge.endsAt-challenge.startedAt>31*86400000||!Array.isArray(challenge.sessions)||challenge.sessions.length>500||!challenge.sessions.every(r=>plain(r)&&typeof r.id==='string'&&r.id.length>0&&r.id.length<200&&Number.isFinite(r.at)&&r.at>=challenge.startedAt&&r.at<challenge.endsAt)||new Set(challenge.sessions.map(r=>r.id)).size!==challenge.sessions.length))throw Error('Invalid challenge.');
    const rotation=get('pos_rotation_v1');if(rotation?.lastAlternative!=null&&!['barbell','bodyweight'].includes(rotation.lastAlternative))throw Error('Invalid alternative rotation.');if(rotation&&(!MODALITIES.includes(rotation.lastModality)||!plain(rotation.lastVariants)||!Object.entries(rotation.lastVariants).every(([m,v])=>POS_VARIANTS[m]&&POS_VARIANTS[m][v])))throw Error('Invalid rotation.');
    const equipment=get('pos_equipment_v1');if(equipment&&!Object.values(equipment).every(v=>plain(v)&&(v.weight===''||(Number.isFinite(v.weight)&&v.weight>=0&&v.weight<=1500))&&typeof v.bench==='string'&&v.bench.length<=60&&typeof v.rack==='string'&&v.rack.length<=60))throw Error('Invalid equipment settings.');
    const benchmarkCycle=get(LS_BENCHMARK_CYCLE_KEY);
    if(benchmarkCycle&&(!Number.isFinite(benchmarkCycle.startedAt)||benchmarkCycle.startedAt<=0||(benchmarkCycle.lastFailedAtCount!==undefined&&(!Number.isInteger(benchmarkCycle.lastFailedAtCount)||benchmarkCycle.lastFailedAtCount<0))))throw Error('Invalid test cycle.');
    const cycle=get('pos_kb_pattern_cycle_v1');
    if(cycle&&(!Number.isInteger(cycle.next)||cycle.next<0||cycle.next>3||(cycle.lastSessionId!==undefined&&typeof cycle.lastSessionId!=='string')))throw Error('Invalid kettlebell pattern cycle.');
    if(a?.session?.kbCycleStep!==undefined&&(!Number.isInteger(a.session.kbCycleStep)||a.session.kbCycleStep<0||a.session.kbCycleStep>3))throw Error('Invalid active pattern cycle.');
    return backup;
  }
  function applyBackup(backup){
    const old=programStorage.capture();
    try{programStorage.replace(backup.data);}catch(error){programStorage.replace(old);throw Error('Restore failed. Your previous data was kept. Free device storage and try again.');}
    syncWidget();closeModal();boot();
  }
  window.receiveBellBackup=text=>{
    try{
      const backup=validateBackup(text),get=key=>backup.data[key]?JSON.parse(backup.data[key]):null;
      const logs=get(LOGBOOK_KEY)||[],tests=get(LS_BENCHMARK_HISTORY_KEY)||[],count=get(LS_TRAIN_COUNT_KEY);
      openModal({title:'Restore this backup?',text:'This replaces your current logbook, Bell Tests, progress, settings and active session. It does not merge them.',bodyHTML:'<p>Created: <strong>'+escapeHTML(new Date(backup.createdAt).toLocaleString('en-GB'))+'</strong></p><p>'+logs.length+' logbook sessions · '+tests.length+' Bell Tests · Practice count: '+(count?.n||0)+'</p><p>Current device: '+readLogbook().length+' logbook sessions · '+loadBenchmarkHistory().length+' Bell Tests</p><p class="small">Export your current data first if you want to keep it.</p>',actionsHTML:'<button id="confirmRestore" class="btn danger">Replace data and restore</button><button id="cancelRestore" class="btn">Cancel</button>'});
      document.getElementById('cancelRestore').onclick=openBackupSettings;
      document.getElementById('confirmRestore').onclick=()=>{stopRest();Object.values(timers).forEach(t=>t?.pause());try{applyBackup(backup);}catch(e){showDataMessage('Restore failed',e.message);}};
    }catch(e){showDataMessage('Cannot restore backup',e.message);}
  };
  window.bellFileResult=(ok,message)=>showDataMessage(ok?'Backup saved':'Backup',message);
  function openBackupSettings(){
    openModal({title:'Backup & restore',text:'Save a JSON backup of your logbook, progress, Bell Tests, settings and active session. Keep the file somewhere you can access on a new phone.',actionsHTML:'<button id="exportBackup" class="btn good">Export backup</button><button id="importBackup" class="btn">Restore backup</button><button id="backupBack" class="btn">Back</button>'});
    document.getElementById('backupBack').onclick=openPracticeModeSelector;
    document.getElementById('exportBackup').onclick=()=>{
      try{
        const text=createBackup();if(new Blob([text]).size>MAX_BACKUP_BYTES)throw Error('The backup exceeds the 4 MB file limit.');
        if(window.BellFiles){BellFiles.exportBackup(text);return;}
        const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='Path-Of-Strength-backup-'+todayKey()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
      }catch(e){showDataMessage('Export failed',e.message);}
    };
    document.getElementById('importBackup').onclick=()=>{
      if(window.BellFiles){BellFiles.importBackup();return;}
      const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{const f=input.files[0];if(!f)return;if(f.size>MAX_BACKUP_BYTES){showDataMessage('Cannot restore backup','The backup is too large (maximum 4 MB).');return;}try{window.receiveBellBackup(await f.text());}catch(e){showDataMessage('Cannot read file',e.message);}};input.click();
    };
  }

  window.pollBellFiles=()=>{try{if(!window.BellFiles)return;const raw=BellFiles.takeResult();if(!raw)return;const r=JSON.parse(raw);if(r.kind==="import")window.receiveBellBackup(r.text);else window.bellFileResult(r.ok,r.message);}catch(e){showDataMessage("Backup error","Please select the file again.");}};

  const POS_PREFS='pos_preferences_v1', POS_ROTATION='pos_rotation_v1', POS_EQUIPMENT='pos_equipment_v1';
  const MODALITIES=['kettlebell','barbell','bodyweight'];
  const MODALITY_LABEL={kettlebell:'Kettlebell',barbell:'Barbell',bodyweight:'Bodyweight'};
  const POS_VARIANTS={
    barbell:{A:['Barbell Back Squat','Bench Press','Sumo Deadlift'],B:['Front Squat','Shoulder Press','Conventional Deadlift'],C:['Zercher Squat','Incline Bench Press','Goodmorning']},
    bodyweight:{A:['Pistol Squat','Handstand Push Up','Tactical Pull Up'],B:['Top Down Pistol','One-arm Push Up','Front Lever / Hanging Leg Raise']}
  };
  function posPreferences(){
    const p=loadJSON(POS_PREFS)||{};
    const selected=Array.isArray(p.enabledModalities)?MODALITIES.filter(m=>p.enabledModalities.includes(m)):MODALITIES.slice();
    const enabledModalities=selected.length?selected:MODALITIES.slice();
    const selectedWork=Array.isArray(p.workModalities)?enabledModalities.filter(m=>p.workModalities.includes(m)):[];
    const workModalities=selectedWork.length?selectedWork:[enabledModalities.includes('kettlebell')?'kettlebell':enabledModalities[0]];
    return {enabledModalities,workModalities,showSwap:p.showSwap===true};
  }
  function posRotation(){
    const saved=loadJSON(POS_ROTATION)||{};
    const history=readLogbook().filter(r=>r.kind==='training').sort((a,b)=>b.completedAt-a.completedAt);
    const lastAlternative=history.find(r=>POS_VARIANTS[r.modality]);
    const lastVariants={...saved.lastVariants};
    for(const m of ['barbell','bodyweight']){
      const last=history.find(r=>r.modality===m&&POS_VARIANTS[m][r.variant]);
      if(!lastVariants[m]&&last)lastVariants[m]=last.variant;
    }
    return {...saved,lastModality:saved.lastModality||history[0]?.modality||'kettlebell',lastAlternative:saved.lastAlternative||lastAlternative?.modality||null,lastVariants};
  }
  function nextAlternative(rotation=posRotation()){
    const allowed=['barbell','bodyweight'].filter(m=>posPreferences().enabledModalities.includes(m));
    return allowed.find(m=>m!==rotation.lastAlternative)||allowed[0]||null;
  }
  function variantLabel(modality,variant){return modality==='bodyweight'?({A:'1',B:'2'}[variant]||variant):variant;}
  function posSession(modality,rotation=posRotation()){
    const variants=POS_VARIANTS[modality],keys=Object.keys(variants);
    const variant=keys[(keys.indexOf(rotation.lastVariants?.[modality])+1)%keys.length];
    return {variant,circuit:variants[variant].map(exercise=>({exercise,baseExercise:exercise,patternLabel:MODALITY_LABEL[modality]}))};
  }
  function recordModality(active){
    if(!['FULL','MINI'].includes(active.mode))return;
    const rotation=posRotation(),modality=active.modality||'kettlebell';
    rotation.lastModality=modality;
    if(POS_VARIANTS[modality]){rotation.lastAlternative=modality;rotation.lastVariants[modality]=active.session.variant;}
    saveJSON(POS_ROTATION,rotation);
  }
  function openAlternativeSettings(){
    const enabled=posPreferences().enabledModalities;
    openModal({title:'Alternative strength training',text:'Kettlebell stays your default. Select the alternatives you have available. Only completed sessions advance the rotation.',bodyHTML:'<label class="weekday-option"><input id="showSwap" type="checkbox" '+(posPreferences().showSwap?'checked':'')+'><span>Show swap button during training</span></label><div class="hr"></div>'+['barbell','bodyweight'].map(m=>'<label class="weekday-option"><input type="checkbox" data-alternative="'+m+'" '+(enabled.includes(m)?'checked':'')+'><span>'+MODALITY_LABEL[m]+'</span></label>').join(''),actionsHTML:'<button id="cancelAlternatives" class="btn">Cancel</button><button id="saveAlternatives" class="btn primary">Save</button>'});
    document.getElementById('cancelAlternatives').onclick=openPracticeModeSelector;
    document.getElementById('saveAlternatives').onclick=()=>{const selected=Array.from(document.querySelectorAll('[data-alternative]:checked')).map(x=>x.dataset.alternative);saveJSON(POS_PREFS,{...posPreferences(),enabledModalities:['kettlebell',...selected],workModalities:['kettlebell'],showSwap:document.getElementById('showSwap').checked});closeModal();boot();};
  }
  function swapButton(){if(!posPreferences().showSwap)return '';return '<button id="btnSwapModality" class="btn swap-kettlebell" aria-label="Switch modality" title="Switch modality"><svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M5 12a12 12 0 0 1 21-4m0-5v6h-6M27 20A12 12 0 0 1 6 24m0 5v-6h6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';}
  function openModalitySwap(){
    const a=loadActive();if(!a||a.phase!=='TRAINING'||a.completionRecorded)return;
    Object.values(timers).forEach(t=>t?.pause());stopRest();releaseWakeLock();
    const next=nextAlternative(),current=a.modality||'kettlebell';
    const alternative=next&&next!==current?'<button class="btn primary" id="chooseAlternative">Other strength training · '+MODALITY_LABEL[next]+' '+variantLabel(next,posSession(next).variant)+'</button>':'';
    openModal({title:'Switch this session',text:'Only completed strength sessions advance the alternatives. Switching restarts the timer and set counts. Your next training starts with kettlebell.',actionsHTML:alternative+(current!=='kettlebell'?'<button class="btn" data-swap="kettlebell">Back to Kettlebell</button>':'')+'<button class="btn" data-support="RECOVERY">Active Recovery</button><button class="btn" data-support="ZONE2">Zone 2</button><button id="cancelSwap" class="btn">Cancel</button>'});
    const choose=document.getElementById('chooseAlternative');if(choose)choose.onclick=()=>swapModality(next);
    document.querySelectorAll('[data-swap]').forEach(b=>b.onclick=()=>swapModality('kettlebell'));
    document.querySelectorAll('[data-support]').forEach(b=>b.onclick=()=>{if(b.dataset.support==='ZONE2')openZone2Setup(false);else startSupportSession('RECOVERY',false);});
    document.getElementById('cancelSwap').onclick=()=>{closeModal();boot();};
  }
  function swapModality(modality){
    const a=loadActive();if(!a||a.phase!=='TRAINING'||a.completionRecorded||!MODALITIES.includes(modality)||(modality!=='kettlebell'&&modality!==nextAlternative())||modality===(a.modality||'kettlebell'))return;
    Object.values(timers).forEach(t=>t?.pause());stopRest();releaseWakeLock();
    const day=loadDayState(),seconds=modality==='kettlebell'?getCircuitSeconds(day?.total??(a.mode==='MINI'?2:3)):modality==='bodyweight'?1200:0;
    const session=modality==='kettlebell'?generateSession('FULL'):posSession(modality);if(session.memNext)saveMemory(session.memNext);
    a.modality=modality;a.session=session;a.setCounts={};a.repCounts={};a.repEntries={};a.circuitSeconds=seconds;a.timers={circuitLeft:seconds,carryLeft:300};
    delete a.exerciseLoads;Object.assign(a,sessionFocus(modality));a.trainingNumber=nextProgressionTrainingNumber(a.mode,'progression');
    delete a.equipment;delete a.circuitCompleted;if(modality==='barbell')a.equipment=loadJSON(POS_EQUIPMENT)||{};
    saveActive(a);if(day){day.circuitSeconds=seconds;saveDayState(day);}closeModal();boot();
  }
  function barbellFields(active,item,index){
    const values=active.equipment?.[item.exercise]||{};
    return '<div class="equipment-fields">'+[['weight','Weight (kg)','number'],['bench','Bench position','text'],['rack','Rack height','text']].map(([key,label,type])=>'<label>'+label+'<input data-equipment="'+key+'" data-ex-index="'+index+'" type="'+type+'" '+(type==='number'?'min="0" max="1500" step="0.5" inputmode="decimal"':'maxlength="60"')+' value="'+escapeHTML(values[key]??'')+'" placeholder="'+(key==='weight'?'kg':'—')+'"></label>').join('')+'</div>';
  }
  function renderModalityTraining(active){
    sessionIdentity(active);saveActive(active);
    const bb=active.modality==='barbell',session=active.session;
    leftCard.innerHTML='<p class="eyebrow">Today’s practice</p><h2>'+MODALITY_LABEL[active.modality]+' '+variantLabel(active.modality,session.variant)+'</h2><h3>'+(bb?'3 sets × 3–5 reps':'Main circuit · 20 minutes')+'</h3><p class="small">'+(bb?'Complete all three sets of one exercise before moving to the next. Warm up first and rest as needed between sets.':'Cycle through the three exercises. Rest as needed within the 20 minutes. For one-sided exercises, train both sides.')+'</p><p class="small">Optional: log completed reps. For one-sided exercises, count reps per side after completing both sides.</p><div class="pos-exercises">'+session.circuit.map((item,i)=>'<div class="exercise pos-exercise"><div class="ex-left"><div class="ex-title">'+escapeHTML(item.exercise)+'</div><div class="ex-meta">'+(bb?'3 sets × 3–5 reps':formatPrescription(item,active.trainingStyle))+'</div>'+(bb?barbellFields(active,item,i):'')+setCounter(active,'circuit:'+i,item.exercise)+'</div></div>').join('')+'</div>'+(bb?'<p id="equipmentStatus" class="small" role="status">Saved per exercise and restored next time.</p><button id="saveEquipment" class="btn">Save equipment settings</button>':'')+'<div class="session-actions"><button id="btnFinish" class="btn primary">Finish '+(bb?'training':'circuit')+'</button>'+swapButton()+'</div>';
    const swap=document.getElementById('btnSwapModality');if(swap)swap.onclick=openModalitySwap;
    bindSetCounters(active.id);
    if(bb){
      renderRightNone();
      const save=()=>{
        const a=loadActive();if(!a||a.id!==active.id)return;
        const equipment=loadJSON(POS_EQUIPMENT)||{};a.equipment=a.equipment||{};
        for(const input of leftCard.querySelectorAll('[data-equipment]')){
          if(!input.checkValidity()){input.reportValidity();return;}
        }
        leftCard.querySelectorAll('[data-equipment]').forEach(input=>{
          const name=session.circuit[Number(input.dataset.exIndex)].exercise;
          a.equipment[name]=a.equipment[name]||{};
          a.equipment[name][input.dataset.equipment]=input.type==='number'&&input.value!==''?Number(input.value):input.value;
          equipment[name]={...a.equipment[name]};
        });
        saveJSON(POS_EQUIPMENT,equipment);saveActive(a);
        document.getElementById('equipmentStatus').textContent='Equipment settings saved ✓';
      };
      leftCard.querySelectorAll('[data-equipment]').forEach(input=>input.onchange=save);
      document.getElementById('saveEquipment').onclick=save;
    }else{
      timers.circuit=makeTimer(1200,left=>{const a=loadActive();if(a){a.timers.circuitLeft=left;saveActive(a);}});
      timers.circuit.left=Math.max(0,active.timers?.circuitLeft??1200);renderRightTimer('Circuit (20:00)','circuit',active.trainingStyle);
    }
    document.getElementById('btnFinish').onclick=()=>{if(timers.circuit)timers.circuit.sync();completeSession();};
    setModePill(MODALITY_LABEL[active.modality]+' '+variantLabel(active.modality,session.variant));releaseWakeLock();
  }

  const WELCOME_VERSION='1';
  function welcomeAccepted(){return loadJSON('pos_safety_ack_v1')?.version===WELCOME_VERSION;}
  function showSafetyNotice(review=false){
    appModal.dataset.locked=review?'0':'1';
    openModal({title:'Before you begin',text:'Read this before using Path Of Strength.',bodyHTML:'<div class="intro-copy"><p>This app provides general fitness guidance, not individual medical advice or supervision. Exercise carries a risk of injury.</p><p>You are responsible for choosing suitable weights, exercises and effort, checking your equipment and environment, and using controlled technique. Stop if you experience pain, dizziness or unusual symptoms. Seek qualified advice if you are unsure whether an exercise is suitable for you.</p><p>To the extent permitted by applicable law, the maker of Path Of Strength excludes liability for loss arising from misuse of the app or training beyond your abilities. Nothing in this notice excludes liability or limits consumer rights where the law does not allow it. Results are not guaranteed.</p></div>'+(review?'':'<label class="cal-skill"><input id="safetyCheck" type="checkbox"><span>I have read and understood this notice.</span></label>'),actionsHTML:review?'<button id="safetyClose" class="btn">Back</button>':'<button id="safetyContinue" class="btn primary" disabled>Continue</button>'});
    if(review){document.getElementById('safetyClose').onclick=openPracticeModeSelector;return;}
    document.getElementById('safetyCheck').onchange=e=>document.getElementById('safetyContinue').disabled=!e.target.checked;
    document.getElementById('safetyContinue').onclick=()=>{if(!document.getElementById('safetyCheck').checked)return;saveJSON('pos_safety_ack_v1',{version:WELCOME_VERSION,acceptedAt:Date.now()});showProgramIntroduction();};
  }
  function showProgramIntroduction(review=false){
    appModal.dataset.locked=review?'0':'1';
    const philosophy=review?'<section aria-label="Breadth With Structure"><h3>Breadth With Structure</h3><p>Strength is not only what you can lift in perfect conditions. It is what remains available when life asks for something unexpected.</p><p>Learn the basics deeply, but do not let mastery become limitation. Carry, climb, sprint, rise, reach, brace, adapt. Build a body with more than one answer.</p><p>Let the Big Six be your roots, not your cage.</p><p>Choose a path broad enough for life, structured enough for progress, and simple enough to keep walking.</p><p>Then stop redesigning the road. Practice it.</p></section><div class="hr"></div>':'';
    openModal({title:'The practice is the path',text:'Daily kettlebell practice for attention, strength and physical capacity.',bodyHTML:'<div class="intro-copy">'+philosophy+'<h3>Practice with attention</h3><p>Choose one clear intention, then return to the work in front of you.</p><h3>Build your capacity</h3><p>Rate Recovery, Energy and Sleep quality from 1 to 5. Ratings of 1–2 lower readiness; 3–5 count equally toward the session choice. Train three patterns in a four-session cycle; only completed kettlebell circuits advance it.</p><p>Choose Path of Strength for 3–5 grind reps and 5–10 ballistics, or Path of Hypertrophy for 6–12 and 10–20. Double Clean follows the grind range. Rest as needed, then choose whether to add an accessory and carry.</p><h3>Roots, not a cage</h3><p>PoS keeps its broad exercise library. When a Big Six lift has been absent for several completed kettlebell sessions, it quietly takes priority when its movement pattern fits. The rest of the circuit stays open to variety. Get-Up returns as a regular post-circuit practice.</p><h3>Own your starting bell</h3><p>Calibrate with all six skills, one round with full rest. The Bell Test needs 28 completed strength-training days and the six volume checks for your path at your current bell. Hypertrophy work can prepare you, but never unlocks a heavier bell automatically.</p><h3>Choose your practice</h3><p>Kettlebell is the practice. Active Recovery and Zone 2 remain separate choices and do not advance the kettlebell cycle.</p><p>Use the logbook to review your practice and Backup &amp; restore to save your data.</p></div>',actionsHTML:'<button id="introDone" class="btn primary">'+(review?'Back':'Begin practice')+'</button>'});
    const introCopy=document.querySelector('#modalBody .intro-copy');if(introCopy){introCopy.insertAdjacentHTML('beforeend','<p class="small">Choose Path of Hypertrophy in Training style to switch your training focus. Your choice stays active until you change it.</p>');}
    document.getElementById('introDone').onclick=()=>{if(!review)localStorage.setItem('pos_intro_seen_v1',WELCOME_VERSION);appModal.dataset.locked='0';closeModal();if(review)openPracticeModeSelector();else boot();};
  }
  function extraSessionButton(){return '<div class="gate-alternatives"><button id="btnAdditionalKbMobility" class="btn">KB Mobility</button><button id="btnAdditionalGeneralMobility" class="btn">General Mobility</button><button id="btnAdditionalZone2" class="btn">Zone 2</button></div>';}
  function bindAdditional(){
    const kb=document.getElementById('btnAdditionalKbMobility'),general=document.getElementById('btnAdditionalGeneralMobility'),zone=document.getElementById('btnAdditionalZone2');
    if(kb)kb.onclick=()=>startStandaloneSupport('kettlebell');if(general)general.onclick=()=>startStandaloneSupport('general');if(zone)zone.onclick=()=>startStandaloneSupport('zone2');
  }
  function pauseAllTimers(){Object.values(timers).forEach(t=>t?.pause());stopRest();releaseWakeLock();}
  function openAdditionalSession(){
    const a=loadActive();if(a&&!a.completionRecorded)return;
    pauseAllTimers();
    openModal({title:'Additional session',text:'Save a separate entry. Your completed training and kettlebell cycle stay intact.',actionsHTML:'<button id="extraZone2" class="btn primary">Zone 2</button><button id="extraRecovery" class="btn">Active Recovery</button><button id="extraCancel" class="btn">Cancel</button>'});
    document.getElementById('extraZone2').onclick=()=>openZone2Setup(true);
    document.getElementById('extraRecovery').onclick=()=>startSupportSession('RECOVERY',true);
    document.getElementById('extraCancel').onclick=()=>{closeModal();boot();};
  }
  function startSupportSession(mode,supplemental,settings={}){
    const old=loadActive();if(!supplemental&&(!old||old.completionRecorded))return;
    if(supplemental&&old&&!old.completionRecorded)return;
    pauseAllTimers();
    const a=sessionIdentity({day:todayKey(),mode,phase:mode==='ZONE2'?'ZONE2':'MOBILITY',supplemental,gateVersion:2,timers:mode==='ZONE2'?{zone2Left:settings.plannedSeconds}:{mobilityLeft:DUR.mobilitySec},mobilityChecks:{},...settings});
    if(!supplemental){if(validRecoveryRatings(old.recoveryRatings))a.recoveryRatings={...old.recoveryRatings};a.sessionNumber=old.sessionNumber;const day=loadDayState();if(day){day.modeLocked=mode;saveDayState(day);}}
    saveActive(a);closeModal();boot();return a;
  }
  function startStandaloneSupport(kind){
    pauseAllTimers();
    const zone2=kind==='zone2',plan=kind==='kettlebell'||kind==='general'?kind:null;
    const a=sessionIdentity({day:todayKey(),mode:zone2?'ZONE2':'RECOVERY',phase:zone2?'ZONE2':'MOBILITY',supplemental:true,gateVersion:3,timers:zone2?{zone2Left:1800}:{mobilityLeft:DUR.mobilitySec},mobilityChecks:{},...(zone2?{plannedSeconds:1800,activity:'Other'}:{mobilityPlan:plan})});
    saveActive(a);boot();
  }
  function openZone2Setup(supplemental=false){
    openModal({title:'Zone 2',text:supplemental?'Add a separate session, now or after you have done it.':'Replace this session with Zone 2.',bodyHTML:'<label class="cal-weight">Activity<select id="zone2Activity"><option>Walking</option><option>Cycling</option><option>Rowing</option><option>Other</option></select></label><label class="cal-weight">Minutes<input id="zone2Minutes" class="benchmarkInput" type="number" min="1" max="300" step="1" required value="20"></label><p class="small">Use your usual easy aerobic effort. Duration alone does not verify your heart-rate zone.</p>',actionsHTML:'<button id="startZone2Session" class="btn primary">Start timer</button><button id="logZone2Session" class="btn">Log completed session</button><button id="cancelZone2Setup" class="btn">Cancel</button>'});
    const start=manual=>{const input=document.getElementById('zone2Minutes');if(!input.reportValidity())return;const a=startSupportSession('ZONE2',supplemental,{plannedSeconds:Number(input.value)*60,activity:document.getElementById('zone2Activity').value});if(!a)return;if(manual){a.durationSeconds=a.plannedSeconds;a.manualEntry=true;saveActive(a);completeSession();}else document.getElementById('btnStart').click();};
    document.getElementById('startZone2Session').onclick=()=>start(false);document.getElementById('logZone2Session').onclick=()=>start(true);
    document.getElementById('cancelZone2Setup').onclick=()=>{closeModal();boot();};
  }
  function renderZone2Session(active){
    leftCard.innerHTML='<h2>Zone 2</h2><p>'+escapeHTML(active.activity)+' · '+active.plannedSeconds/60+' minutes</p><p class="small">'+(active.supplemental?'Additional session. Your earlier training is already saved.':'An easy aerobic practice today.')+'</p><div class="row"><button id="finishZone2" class="btn primary">Finish &amp; log</button><button id="discardZone2" class="btn">Discard</button></div>';
    timers.zone2=makeTimer(active.plannedSeconds,left=>{const a=loadActive();if(a?.id===active.id){a.timers.zone2Left=left;saveActive(a);}});
    timers.zone2.left=active.timers.zone2Left;renderRightTimer('Zone 2','zone2');setModePill('Zone 2');
    document.getElementById('finishZone2').onclick=()=>{
      timers.zone2.pause();const a=loadActive();
      const elapsed=Math.max(1,Math.round((a.plannedSeconds-a.timers.zone2Left)/60));
      openModal({title:'Save Zone 2',text:'Confirm the minutes you actually completed.',bodyHTML:'<label class="cal-weight">Completed minutes<input id="zone2CompletedMinutes" class="benchmarkInput" type="number" min="1" max="300" step="1" required value="'+elapsed+'"></label>',actionsHTML:'<button id="confirmZone2Log" class="btn primary">Save session</button><button id="backZone2" class="btn">Back</button>'});
      document.getElementById('confirmZone2Log').onclick=()=>{const input=document.getElementById('zone2CompletedMinutes');if(!input.reportValidity())return;const current=loadActive();current.durationSeconds=Number(input.value)*60;current.manualEntry=false;saveActive(current);closeModal();completeSession();};
      document.getElementById('backZone2').onclick=()=>{closeModal();boot();};
    };
    document.getElementById('discardZone2').onclick=()=>{pauseAllTimers();openModal({title:'Discard this Zone 2 session?',text:'This session will not be logged. Any earlier training remains saved.',actionsHTML:'<button id="confirmDiscardZone2" class="btn danger">Discard</button><button id="keepZone2" class="btn">Keep session</button>'});document.getElementById('confirmDiscardZone2').onclick=()=>{const a=loadActive();clearActive();if(!a.supplemental)localStorage.removeItem(LS_DAY_KEY);closeModal();boot();};document.getElementById('keepZone2').onclick=()=>{closeModal();boot();};};
  }


  function practiceRecords(){const seen=new Set();return readLogbook().filter(r=>['training','bell-test','zone2','walking','recovery'].includes(r.kind)&&Number.isFinite(r.completedAt)&&!seen.has(r.id)&&(seen.add(r.id),true));}
  function practiceSummary(date=new Date()){
    const all=practiceRecords(),records=all.filter(r=>{const d=new Date(r.completedAt);return d.getFullYear()===date.getFullYear()&&d.getMonth()===date.getMonth()&&r.completedAt<=date.getTime();});
    return {month:date.toLocaleDateString('en-GB',{month:'long',year:'numeric'}),total:records.length,all:all.filter(r=>r.completedAt<=date.getTime()).length,strength:records.filter(r=>r.kind==='training').length,zone2:records.filter(r=>r.kind==='zone2').length,recovery:records.filter(r=>['walking','recovery'].includes(r.kind)).length};
  }
  function renderPracticeCount(){const el=document.getElementById('practiceHeader');if(!el)return;const p=practiceSummary();el.innerHTML='<span style="display:block;font-size:11px;font-weight:normal">'+p.month+'</span><span>'+p.total+' '+(p.total===1?'practice':'practices')+'</span>';el.onclick=()=>{openModal({title:p.month,text:p.total+' practices · Keep returning.',bodyHTML:'<p>'+p.strength+' strength · '+p.zone2+' Zone 2 · '+p.recovery+' recovery</p><p class="small">'+p.all+' practices recorded in total. Earlier sessions stay in your logbook.</p>',actionsHTML:'<button id="practiceCountClose" class="btn">Close</button>'});document.getElementById('practiceCountClose').onclick=closeModal;};}
  const MONTHLY_KEY='pos_monthly_v1';
  function monthlyState(){return loadJSON(MONTHLY_KEY)||{entries:[],deferredUntil:0};}
  function monthKey(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
  function monthlyDue(){const d=new Date(),first=new Date(d.getFullYear(),d.getMonth(),1);first.setDate(1+(7-first.getDay())%7);const state=monthlyState();return Date.now()>=first.getTime()&&Date.now()>=state.deferredUntil&&!state.entries.some(e=>e.month===monthKey());}
  function deferMonthly(){const s=monthlyState(),next=new Date();next.setHours(0,0,0,0);next.setDate(next.getDate()+1);s.deferredUntil=next.getTime();saveJSON(MONTHLY_KEY,s);closeModal();boot();}
  function renderMonthlyPrompt(){const el=document.getElementById('monthlyCard');if(!el)return;el.hidden=!!loadActive()||!monthlyDue();if(el.hidden)return;el.innerHTML='<strong>A moment to reflect</strong><p class="small">Your monthly check-in is ready. Two minutes, at your own pace.</p><div class="row"><button id="monthlyOpen" class="btn">Check in</button><button id="monthlyLater" class="btn">Later</button></div>';document.getElementById('monthlyOpen').onclick=openMonthlyCheckin;document.getElementById('monthlyLater').onclick=deferMonthly;}
  function welcomeBack(){const last=readLogbook().filter(r=>r.kind==='training').reduce((n,r)=>Math.max(n,r.completedAt),0);return last&&Date.now()-last>=7*86400000?'<section class="card"><h3>Welcome back</h3><p>Your earlier work is still here. No catching up needed. Start with how you feel today.</p></section>':'';}
  function feelingControls(r){if(!r||r.kind==='bell-test')return '';return '<div class="session-feeling" data-feeling-id="'+escapeHTML(r.id)+'"><p class="small">'+(r.kind==='training'&&(r.modality||'kettlebell')==='kettlebell'?'How did the circuit feel?':'How did this feel?')+' <span>Optional</span></p><div class="row">'+[['light','Light'],['good','Good'],['heavy','Heavy']].map(([v,label])=>'<button class="btn '+(r.feeling===v?'primary':'')+'" data-feeling="'+v+'" aria-pressed="'+(r.feeling===v)+'">'+label+'</button>').join('')+'<button class="btn" data-feeling="">Clear</button></div><label class="session-note"><span class="small">Session note <em>Optional</em></span><textarea data-session-note maxlength="500" rows="2" placeholder="What would you like to remember?">'+escapeHTML(r.note||'')+'</textarea></label><p class="small" data-feeling-status role="status">'+(r.feeling?'Saved. No change to your program.':'')+'</p></div>';}
  function bindFeelings(root){root?.querySelectorAll('[data-feeling-id]').forEach(row=>{const save=mutate=>{const logs=readLogbook(),r=logs.find(x=>x.id===row.dataset.feelingId);if(!r)return null;mutate(r);saveJSON(LOGBOOK_KEY,logs);return r;};row.querySelectorAll('[data-feeling]').forEach(button=>button.onclick=()=>{const r=save(record=>{if(button.dataset.feeling)record.feeling=button.dataset.feeling;else delete record.feeling;});if(!r)return;row.querySelectorAll('[data-feeling]').forEach(b=>{const selected=!!r.feeling&&b.dataset.feeling===r.feeling;b.classList.toggle('primary',selected);b.setAttribute('aria-pressed',String(selected));});row.querySelector('[data-feeling-status]').textContent=r.feeling?'Saved. No change to your program.':'Cleared.';});const note=row.querySelector('[data-session-note]');if(note)note.onchange=()=>{const value=note.value.trim().slice(0,500),r=save(record=>{if(value)record.note=value;else delete record.note;});if(r)row.querySelector('[data-feeling-status]').textContent=value?'Note saved.':'Note cleared.';};});}
  function completionReflection(id,includeFeeling=true){const r=readLogbook().find(r=>r.id===id);return r?positiveProgress(r)+(includeFeeling?feelingControls(r):''):'';}
  function openMonthlyCheckin(){
    const state=monthlyState(),current=state.entries.find(e=>e.month===monthKey())||{},now=new Date(),from=new Date(now.getFullYear(),now.getMonth()-1,1).getTime(),to=new Date(now.getFullYear(),now.getMonth(),1).getTime();
    const logs=readLogbook().filter(r=>r.completedAt>=from&&r.completedAt<to),strength=logs.filter(r=>r.kind==='training').length,zone=logs.filter(r=>r.kind==='zone2').length,recovery=logs.filter(r=>['recovery','walking'].includes(r.kind)).length;
    const feelings=['light','good','heavy'].map(f=>logs.filter(r=>r.feeling===f).length);
    const highlights=logs.filter(r=>r.kind==='training').sort((a,b)=>b.completedAt-a.completedAt).flatMap(r=>(r.exercises||[]).map(ex=>({name:ex.name,text:exerciseProgress(r,ex)})).filter(x=>x.text)).slice(0,3);
    const field=(key,label)=>'<label style="display:block;margin-top:12px">'+label+'<textarea id="monthly-'+key+'" maxlength="500" rows="2" style="display:block;width:100%;box-sizing:border-box;font:inherit;padding:8px;border:1px solid #b7c0b0;border-radius:8px;background:#fffdf8">'+escapeHTML(current[key]||'')+'</textarea></label>';
    const history=state.entries.slice().sort((a,b)=>b.at-a.at).slice(0,12).map(e=>'<details><summary>'+escapeHTML(e.month)+' · '+new Date(e.at).toLocaleDateString('en-GB')+'</summary><p class="small">'+(e.weight==null?'':'Weight: '+e.weight+' kg · ')+(e.fat==null?'':'Body fat: '+e.fat+'%')+'</p>'+[['wentWell','What went well'],['barrier','What got in the way'],['plan','One small agreement']].map(([k,label])=>e[k]?'<p class="small"><strong>'+label+':</strong> '+escapeHTML(e[k])+'</p>':'').join('')+'</details>').join('');
    openModal({title:'Monthly check-in · '+monthKey(),text:'Look back, then choose one small step. Everything here is optional.',bodyHTML:'<p><strong>Previous calendar month</strong><br>'+strength+' strength · '+zone+' Zone 2 · '+recovery+' recovery sessions</p><p class="small">Recorded feelings: '+feelings[0]+' light · '+feelings[1]+' good · '+feelings[2]+' heavy</p>'+highlights.map(x=>'<p class="small"><strong>'+escapeHTML(x.name)+'</strong> · '+escapeHTML(x.text)+'</p>').join('')+field('wentWell','What went well?')+field('barrier','What made starting difficult?')+field('plan','One small agreement for the coming month')+'<h3>Optional measurements</h3><p class="small">Personal observations, not a score or target. The measurement date is the day you save.</p><div class="row"><label>Body weight (kg)<input id="monthly-weight" style="display:block;width:100%;box-sizing:border-box;font:inherit;padding:8px;border:1px solid #b7c0b0;border-radius:8px;background:#fffdf8" type="number" min="0.1" max="500" step="0.1" inputmode="decimal" value="'+(current.weight??'')+'"></label><label>Body fat (%)<input id="monthly-fat" style="display:block;width:100%;box-sizing:border-box;font:inherit;padding:8px;border:1px solid #b7c0b0;border-radius:8px;background:#fffdf8" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="'+(current.fat??'')+'"></label></div>'+(history?'<h3>Your check-ins</h3>'+history:'')+'<p id="monthlyError" role="alert"></p>',actionsHTML:'<button id="monthlyCancel" class="btn">Later</button><button id="monthlySave" class="btn primary">Save check-in</button>'});
    document.getElementById('monthlyCancel').onclick=deferMonthly;
    document.getElementById('monthlySave').onclick=()=>{
      const weight=document.getElementById('monthly-weight'),fat=document.getElementById('monthly-fat');if(!weight.reportValidity()||!fat.reportValidity())return;
      const e={month:monthKey(),at:Date.now(),weight:weight.value===''?null:Number(weight.value),fat:fat.value===''?null:Number(fat.value)};
      for(const key of ['wentWell','barrier','plan']){e[key]=document.getElementById('monthly-'+key).value.trim();if(/[<>]/.test(e[key])){document.getElementById('monthlyError').textContent='Please use plain text without angle brackets.';return;}}
      state.entries=state.entries.filter(x=>x.month!==e.month);state.entries.push(e);state.deferredUntil=0;saveJSON(MONTHLY_KEY,state);closeModal();boot();
    };
  }

  function openingDue(){return localStorage.getItem('pos_opening_seen_day_v1')!==todayKey()&&!loadActive()&&!Object.values(timers).some(t=>t?.running);}
  function maybeOpeningScreen(){
    const el=document.getElementById('practiceOpening');if(!el.hidden)return true;
    if(!welcomeAccepted()||localStorage.getItem('pos_intro_seen_v1')!==WELCOME_VERSION||!openingDue()||appModal.classList.contains('show'))return false;
    el.hidden=false;document.body.classList.add('opening-visible');document.querySelector('.wrap').inert=true;
    const begin=document.getElementById('beginDailyPractice');begin.onclick=()=>{localStorage.setItem('pos_opening_seen_day_v1',todayKey());el.hidden=true;document.body.classList.remove('opening-visible');document.querySelector('.wrap').inert=false;boot();document.getElementById('btnMain').focus();try{maybeShowBellTestReminder();}catch{}};
    begin.focus();return true;
  }

  // First boot
  setupInstallPrompt();
  setWakeStatus(false);
  renderRightNone();
    // Check the completed-session Bell Test reminder.
    try{ maybeShowBellTestReminder(); }catch{}

  boot();
  window.pollBellFiles();
})();

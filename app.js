// BLOOM starter. Configure with your Supabase project URL and publishable/anon key.
const SUPABASE_URL = "https://uprbwnhterhlaljjhtrp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_EqB_M_7gfpW5y6ZqENXt_g_PljehNcD";
const $ = id => document.getElementById(id);
let db, user;
const today = () => new Date().toISOString().slice(0,10);
const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function notice(s){$("auth-message").textContent=s}
function toast(s){$("toast").textContent=s;$("toast").classList.remove("hidden");setTimeout(()=>$("toast").classList.add("hidden"),2600)}
if(SUPABASE_URL.startsWith("https://") && !SUPABASE_ANON_KEY.startsWith("PASTE_")){
  db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  db.auth.getSession().then(({data})=>{if(data.session){user=data.session.user;openApp()}});
}else notice("Setup needed: add your Supabase project URL and publishable key to app.js before signing in.");
$("auth-form").addEventListener("submit",async e=>{e.preventDefault();if(!db)return notice("Please complete the Supabase connection first.");const {data,error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error)return notice(error.message);user=data.user;openApp()});
$("signup").addEventListener("click",async()=>{if(!db)return notice("Please complete the Supabase connection first.");const {data,error}=await db.auth.signUp({email:$("email").value,password:$("password").value});notice(error?error.message:(data.session?"Account created.":"Check your email to confirm your BLOOM account."))});
$("logout").addEventListener("click",async()=>{await db.auth.signOut();location.reload()});
const templates={
today:`<div class="grid"><article class="card"><p class="eyebrow">A LITTLE CHECK-IN</p><h2>Your day, your pace.</h2><p>Small steps count. Choose one thing to make today feel good.</p><span class="pill">Daily progress</span></article><article class="card"><p class="eyebrow">TODAY'S FOCUS</p><h2>Make room to bloom</h2><p>Log a habit, move your body, nourish yourself, or take a moment to reset.</p></article><article class="card wide"><h2>Today's habits</h2><div id="today-habits">Loading…</div></article></div>`,
habits:`<div class="grid"><article class="card"><h2>Add a habit</h2><form id="habit-form" class="form"><label>Habit name<input name="name" required placeholder="e.g. Drink water"></label><label>Icon<input name="icon" placeholder="💧"></label><button class="primary">Add habit</button></form></article><article class="card"><h2>Your daily habits</h2><div id="habit-list">Loading…</div></article></div>`,
workouts:`<div class="grid"><article class="card"><h2>Workout diary</h2><form id="workout-form" class="form"><label>Workout type<select name="type"><option>Upper body</option><option>Lower body</option><option>Glutes</option><option>Cardio</option><option>Full body</option><option>Abs</option><option>Active recovery</option><option>Rest day</option></select></label><label>Duration (minutes)<input name="duration" type="number" min="0"></label><label>Notes<textarea name="notes" rows="3" placeholder="Exercises, sets, how it felt…"></textarea></label><button class="primary">Save workout</button></form></article><article class="card"><h2>Recent workouts</h2><div id="workout-list">Loading…</div></article></div>`,
nutrition:`<div class="grid"><article class="card"><h2>Food diary</h2><p>Log meals and nutrition. Food search and barcode lookup are future additions once a suitable free data source is integrated.</p><form id="meal-form" class="form"><label>Meal name<input name="name" required placeholder="e.g. Greek yoghurt and berries"></label><label>Meal type<select name="type"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option></select></label><label>Calories<input name="calories" type="number" min="0"></label><label>Protein (g)<input name="protein" type="number" min="0" step=".1"></label><label>Carbs (g)<input name="carbs" type="number" min="0" step=".1"></label><label>Fat (g)<input name="fats" type="number" min="0" step=".1"></label><label>Fibre (g)<input name="fibre" type="number" min="0" step=".1"></label><button class="primary">Add meal</button></form></article><article class="card"><h2>Today's meals</h2><div id="meal-list">Loading…</div><div class="entry"><strong>Total calories</strong><strong class="metric" id="cal-total">0</strong></div></article></div>`,
journal:`<div class="grid"><article class="card"><h2>Your journal</h2><form id="journal-form" class="form"><label>Title<input name="title" placeholder="A little note…"></label><label>Entry<textarea name="content" rows="6" required placeholder="Write whatever is on your mind…"></textarea></label><button class="primary">Save entry</button></form></article><article class="card"><h2>Recent entries</h2><div id="journal-list">Loading…</div></article></div>`
};
function openApp(){$("login").classList.add("hidden");$("app").classList.remove("hidden");$("today-date").textContent=new Date().toLocaleDateString("en-GB",{weekday:"long",month:"long",day:"numeric"}).toUpperCase();loadTheme();show("today")}
function show(page){document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("content").innerHTML=templates[page];$("page-title").textContent=({today:"A fresh start.",habits:"Little things add up.",workouts:"Move in your own way.",nutrition:"Nourish yourself.",journal:"A space for you."})[page];if(page==="habits")loadHabits();if(page==="workouts")loadWorkouts();if(page==="nutrition")loadMeals();if(page==="journal")loadJournal();bind(page)}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>show(b.dataset.page)));
async function loadHabits(){const {data,error}=await db.from("habits").select("id,name,icon").order("created_at");if(error)return toast(error.message);const {data:logs}=await db.from("habit_logs").select("habit_id").eq("completed_on",today()).eq("completed",true);const done=new Set((logs||[]).map(x=>x.habit_id));const html=(data||[]).map(h=>`<div class="entry"><label><input type="checkbox" class="habit-tick" data-id="${h.id}" ${done.has(h.id)?"checked":""}> ${esc(h.icon||"♡")} ${esc(h.name)}</label></div>`).join("")||"<p>No habits yet — add your first one.</p>";if($("habit-list"))$("habit-list").innerHTML=html;if($("today-habits"))$("today-habits").innerHTML=html;document.querySelectorAll(".habit-tick").forEach(c=>c.addEventListener("change",async()=>{const r=await db.from("habit_logs").upsert({user_id:user.id,habit_id:c.dataset.id,completed_on:today(),completed:c.checked},{onConflict:"habit_id,completed_on"});if(r.error)toast(r.error.message);else loadHabits()}))}
async function loadWorkouts(){const {data,error}=await db.from("workouts").select("*").order("workout_date",{ascending:false}).limit(15);if(error)return toast(error.message);$("workout-list").innerHTML=(data||[]).map(w=>`<div class="entry"><span><b>${esc(w.workout_type)}</b><br>${esc(w.workout_date)} · ${w.duration_minutes||0} min</span><span>${esc(w.notes)}</span></div>`).join("")||"<p>No workouts logged yet.</p>"}
async function loadMeals(){const {data,error}=await db.from("meals").select("*").eq("meal_date",today()).order("created_at");if(error)return toast(error.message);let total=0;$("meal-list").innerHTML=(data||[]).map(m=>{total+=Number(m.calories||0);return `<div class="entry"><span><b>${esc(m.meal_type)}</b><br>${esc(m.name)}</span><span>${m.calories||0} kcal</span></div>`}).join("")||"<p>No meals logged today.</p>";$("cal-total").textContent=total.toLocaleString()}
async function loadJournal(){const {data,error}=await db.from("journal_entries").select("*").order("entry_date",{ascending:false}).limit(10);if(error)return toast(error.message);$("journal-list").innerHTML=(data||[]).map(e=>`<div class="entry"><span><b>${esc(e.title||"Journal entry")}</b><br><small>${esc(e.entry_date)}</small><br>${esc((e.content||"").slice(0,150))}</span></div>`).join("")||"<p>No entries yet.</p>"}
function bind(page){const forms={habits:["habit-form",async f=>db.from("habits").insert({user_id:user.id,name:f.name.value.trim(),icon:f.icon.value.trim()})],workouts:["workout-form",async f=>db.from("workouts").insert({user_id:user.id,workout_date:today(),workout_type:f.type.value,duration_minutes:Number(f.duration.value)||0,notes:f.notes.value})],nutrition:["meal-form",async f=>db.from("meals").insert({user_id:user.id,meal_date:today(),name:f.name.value,meal_type:f.type.value,calories:Number(f.calories.value)||0,protein:Number(f.protein.value)||0,carbs:Number(f.carbs.value)||0,fats:Number(f.fats.value)||0,fibre:Number(f.fibre.value)||0})],journal:["journal-form",async f=>db.from("journal_entries").insert({user_id:user.id,entry_date:today(),title:f.title.value,content:f.content.value})]};if(!forms[page])return;const [id,save]=forms[page];$(id).addEventListener("submit",async e=>{e.preventDefault();const result=await save(e.currentTarget);if(result.error)return toast(result.error.message);toast("Saved to your BLOOM space");show(page)})}

// BLOOM dashboard and progress overview upgrade
templates.today = '<div class="grid"><article class="card welcome wide"><p class="eyebrow">YOUR PERSONAL WELLNESS SPACE</p><h2>A little progress goes a long way.</h2><p>Keep your training, nutrition and everyday routines moving forward — one day at a time.</p></article><article class="card stat-card"><p class="eyebrow">TODAY CALORIES</p><div class="metric" id="dash-calories">—</div><p>kcal logged today</p></article><article class="card stat-card"><p class="eyebrow">WORKOUTS THIS WEEK</p><div class="metric" id="dash-workouts">—</div><p>sessions completed</p></article><article class="card stat-card"><p class="eyebrow">HABITS COMPLETED</p><div class="metric" id="dash-habits">—</div><p id="dash-habit-caption">today</p></article><article class="card stat-card"><p class="eyebrow">MEALS LOGGED</p><div class="metric" id="dash-meals">—</div><p>today</p></article><article class="card wide"><div class="card-heading"><div><p class="eyebrow">YOUR DAILY ROUTINE</p><h2>Today habits</h2></div><button class="text-button" data-go="habits">Manage habits ↗</button></div><div id="today-habits">Loading…</div></article><article class="card wide"><div class="card-heading"><div><p class="eyebrow">A QUICK LOOK BACK</p><h2>Your last 7 days</h2></div><button class="text-button" data-go="progress">See progress ↗</button></div><div id="dashboard-week">Loading your activity…</div></article></div>';
templates.progress = '<div class="grid"><article class="card welcome wide"><p class="eyebrow">YOUR JOURNEY</p><h2>Progress, not perfection.</h2><p>Your weekly activity and nutrition at a glance.</p></article><article class="card stat-card"><p class="eyebrow">WORKOUTS THIS WEEK</p><div class="metric" id="progress-workouts">—</div><p>training sessions</p></article><article class="card stat-card"><p class="eyebrow">AVERAGE DAILY CALORIES</p><div class="metric" id="progress-calories">—</div><p>last seven days</p></article><article class="card wide"><p class="eyebrow">WEEKLY ACTIVITY</p><h2>Your movement and meals</h2><div id="progress-chart">Loading…</div></article><article class="card wide"><p class="eyebrow">COMING NEXT</p><h2>Your full progress history</h2><p>We will add body weight, measurements and private progress photos alongside training and nutrition.</p><span class="pill">Measurements and photo tracking</span></article></div>';
async function loadDashboard(){
 const end=today(), start=new Date(Date.now()-6*86400000).toISOString().slice(0,10);
 const [m,w,h,l]=await Promise.all([db.from("meals").select("calories").eq("meal_date",end),db.from("workouts").select("workout_date").gte("workout_date",start).lte("workout_date",end),db.from("habits").select("id"),db.from("habit_logs").select("habit_id").eq("completed_on",end).eq("completed",true)]);
 for(const r of [m,w,h,l])if(r.error){toast(r.error.message);return}
 const meals=m.data||[], workouts=w.data||[], habits=h.data||[], logs=l.data||[];
 $("dash-calories").textContent=meals.reduce((n,x)=>n+Number(x.calories||0),0).toLocaleString(); $("dash-workouts").textContent=workouts.length; $("dash-habits").textContent=logs.length+"/"+habits.length; $("dash-habit-caption").textContent=habits.length?"completed today":"add your first habits"; $("dash-meals").textContent=meals.length;
 const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d.toISOString().slice(0,10)});
 $("dashboard-week").innerHTML=days.map(d=>{const n=workouts.filter(x=>x.workout_date===d).length;return '<div class="week-day"><span>'+new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short"})+'</span><div class="week-track"><i style="width:'+(n?100:0)+'%"></i></div><b>'+(n?"Workout":"—")+'</b></div>'}).join("");
}
async function loadProgress(){
 const start=new Date(Date.now()-6*86400000).toISOString().slice(0,10),end=today();
 const [w,m]=await Promise.all([db.from("workouts").select("workout_date").gte("workout_date",start).lte("workout_date",end),db.from("meals").select("meal_date,calories").gte("meal_date",start).lte("meal_date",end)]); if(w.error||m.error)return toast((w.error||m.error).message);
 const workouts=w.data||[], meals=m.data||[], days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d.toISOString().slice(0,10)});
 $("progress-workouts").textContent=workouts.length; $("progress-calories").textContent=Math.round(meals.reduce((n,x)=>n+Number(x.calories||0),0)/7).toLocaleString();
 $("progress-chart").innerHTML=days.map(d=>{const n=workouts.filter(x=>x.workout_date===d).length,k=meals.filter(x=>x.meal_date===d).reduce((v,x)=>v+Number(x.calories||0),0);return '<div class="activity-row"><span>'+new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric"})+'</span><div class="activity-bars"><div class="activity-bar"><i style="width:'+Math.min(n*50,100)+'%"></i></div><small>'+(n?n+" workout(s)":"No workout logged")+'</small><div class="activity-bar food"><i style="width:'+(k?Math.min(k/25,100):0)+'%"></i></div><small>'+(k?k.toLocaleString()+" kcal":"No food logged")+'</small></div></div>'}).join("");
}
function show(page){document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("content").innerHTML=templates[page];$("page-title").textContent=({today:"Your dashboard.",progress:"Your progress.",habits:"Little things add up.",workouts:"Move in your own way.",nutrition:"Nourish yourself.",journal:"A space for you.",profile:"My profile."})[page];if(page==="today"){loadHabits();loadDashboard()}if(page==="progress")loadProgress();if(page==="habits")loadHabits();if(page==="workouts")loadWorkouts();if(page==="nutrition")loadMeals();if(page==="journal")loadJournal();if(page==="profile")loadProfile();bind(page);document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)))}


templates.profile = '<div class="grid"><article class="card wide welcome"><p class="eyebrow">YOUR BLOOM ACCOUNT</p><h2>Your space, your style.</h2><p>Personalise how BLOOM looks and manage the details on your account.</p></article><article class="card"><p class="eyebrow">PROFILE DETAILS</p><h2>About you</h2><form id="profile-form" class="form"><label>Display name<input name="display_name" id="profile-name" maxlength="60" placeholder="What should we call you?"></label><label>Email address<input id="profile-email" type="email" disabled></label><button class="primary">Save profile</button></form></article><article class="card"><p class="eyebrow">MAKE IT YOURS</p><h2>Choose your theme</h2><p>Your colour choice is saved on this device for your account.</p><div class="theme-options"><button type="button" class="theme-choice" data-theme="bloom"><span class="swatches"><i></i><i></i><i></i></span><b>Blush Bloom</b><small>Soft pink, cream & cocoa</small></button><button type="button" class="theme-choice" data-theme="sage"><span class="swatches"><i></i><i></i><i></i></span><b>Sage Garden</b><small>Muted green & warm ivory</small></button><button type="button" class="theme-choice" data-theme="lavender"><span class="swatches"><i></i><i></i><i></i></span><b>Lavender Haze</b><small>Soft lilac & plum</small></button><button type="button" class="theme-choice" data-theme="midnight"><span class="swatches"><i></i><i></i><i></i></span><b>Midnight Cocoa</b><small>Deep brown & warm rose</small></button></div></article><article class="card wide"><p class="eyebrow">ACCOUNT</p><h2>Your BLOOM account</h2><p>Your personal entries are connected to the account you signed in with.</p><button class="secondary" id="profile-signout" type="button">Sign out</button></article></div>';
function applyTheme(theme){const allowed=["bloom","sage","lavender","midnight"];const selected=allowed.includes(theme)?theme:"bloom";document.documentElement.dataset.theme=selected;if(user)localStorage.setItem("bloom-theme-"+user.id,selected);}
function loadTheme(){applyTheme(user?localStorage.getItem("bloom-theme-"+user.id)||"bloom":"bloom");}
async function loadProfile(){const metadata=user.user_metadata||{};const name=$("profile-name");if(name)name.value=metadata.display_name||"";const email=$("profile-email");if(email)email.value=user.email||"";document.querySelectorAll(".theme-choice").forEach(b=>{b.classList.toggle("selected",b.dataset.theme===(localStorage.getItem("bloom-theme-"+user.id)||"bloom"));b.addEventListener("click",()=>{applyTheme(b.dataset.theme);document.querySelectorAll(".theme-choice").forEach(x=>x.classList.toggle("selected",x===b));toast("Theme updated");});});$("profile-form").addEventListener("submit",async e=>{e.preventDefault();const display_name=e.currentTarget.display_name.value.trim();const {data,error}=await db.auth.updateUser({data:{display_name}});if(error)return toast(error.message);user=data.user;toast("Profile saved");});$("profile-signout").addEventListener("click",async()=>{await db.auth.signOut();location.reload();});}


document.getElementById("profile-shortcut").addEventListener("click",()=>show("profile"));


// BLOOM nutrition upgrade: daily targets, food library and macro-aware diary.
templates.nutrition = `
<div class="grid">
  <article class="card wide welcome">
    <p class="eyebrow">YOUR DAILY NUTRITION</p>
    <h2>Fuel your day, your way.</h2>
    <p>Track what you eat, keep an eye on your macros and build your own saved food library.</p>
  </article>
  <article class="card wide">
    <div class="card-heading"><div><p class="eyebrow">DAILY INTAKE</p><h2>Today's nutrition</h2></div><span class="pill" id="nutrition-date"></span></div>
    <div class="metric" id="cal-total">0 kcal</div>
    <p id="cal-remaining">Set a calorie goal to see your daily progress.</p>
    <div class="week-track"><i id="cal-progress" style="width:0%"></i></div>
    <div id="macro-summary" class="nutrition-macros"></div>
  </article>
  <article class="card">
    <p class="eyebrow">HYDRATION</p><h2>Water tracker</h2>
    <div class="metric" id="water-total">0.00 L</div>
    <p>Log your water throughout the day.</p>
    <div class="week-track"><i id="water-progress" style="width:0%"></i></div>
    <form id="water-add-form" class="form">
      <label>Add water (ml)<input name="water_ml" type="number" min="1" step="50" placeholder="e.g. 250" required></label>
      <button class="primary">Add water</button>
    </form>
  </article>
  <article class="card">
    <p class="eyebrow">YOUR TARGETS</p><h2>Daily goals</h2>
    <form id="nutrition-goals-form" class="form">
      <label>Calories (kcal)<input name="calories" type="number" min="0" required></label>
      <label>Protein (g)<input name="protein" type="number" min="0" required></label>
      <label>Carbs (g)<input name="carbs" type="number" min="0" required></label>
      <label>Fat (g)<input name="fats" type="number" min="0" required></label>
      <label>Fibre (g)<input name="fibre" type="number" min="0" required></label>
      <button class="primary">Save daily goals</button>
    </form>
  </article>
  <article class="card">
    <p class="eyebrow">ADD TO YOUR DIARY</p><h2>Log food</h2>
    <form id="meal-form" class="form">
      <label>Food / meal name<input name="name" required placeholder="e.g. Chicken, rice and vegetables"></label>
      <label>Meal type<select name="type"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option></select></label>
      <label>Calories<input name="calories" type="number" min="0" required></label>
      <label>Protein (g)<input name="protein" type="number" min="0" step=".1"></label>
      <label>Carbs (g)<input name="carbs" type="number" min="0" step=".1"></label>
      <label>Fat (g)<input name="fats" type="number" min="0" step=".1"></label>
      <label>Fibre (g)<input name="fibre" type="number" min="0" step=".1"></label>
      <button class="primary">Add to today's diary</button>
    </form>
  </article>
  <article class="card wide">
    <div class="card-heading"><div><p class="eyebrow">YOUR FOOD LIBRARY</p><h2>Saved foods</h2></div></div>
    <p>Save foods you eat often, then add them to your diary without typing the nutrition again.</p>
    <form id="saved-food-form" class="form">
      <label>Food name<input name="food_name" required placeholder="e.g. 0% Greek yoghurt"></label>
      <label>Calories per serving<input name="food_calories" type="number" min="0" required></label>
      <label>Protein (g)<input name="food_protein" type="number" min="0" step=".1"></label>
      <label>Carbs (g)<input name="food_carbs" type="number" min="0" step=".1"></label>
      <label>Fat (g)<input name="food_fats" type="number" min="0" step=".1"></label>
      <label>Fibre (g)<input name="food_fibre" type="number" min="0" step=".1"></label>
      <button class="primary">Save food</button>
    </form>
    <div id="saved-food-list">Loading saved foods…</div>
  </article>
  <article class="card wide">
    <p class="eyebrow">FOOD DIARY</p><h2>Today's meals</h2>
    <div id="meal-list">Loading…</div>
  </article>
</div>`;

let bloomFoodCache = [];
let bloomNutritionTotals = {calories:0,protein:0,carbs:0,fats:0,fibre:0};
const bloomNutrients = ["calories","protein","carbs","fats","fibre"];
function bloomNutritionGoals(){return Object.assign({calories:0,protein:0,carbs:0,fats:0,fibre:0},user?.user_metadata?.nutrition_goals||{});}
async function loadMeals(){
  const date=today();
  const {data:mealsData,error}=await db.from("meals").select("*").eq("meal_date",date).order("created_at");
  if(error)return toast(error.message);
  const meals=mealsData||[];
  bloomFoodCache=Array.isArray(user.user_metadata?.bloom_saved_foods)?user.user_metadata.bloom_saved_foods:[];
  bloomNutritionTotals={calories:0,protein:0,carbs:0,fats:0,fibre:0};
  meals.forEach(m=>bloomNutrients.forEach(k=>bloomNutritionTotals[k]+=Number(m[k]||0)));
  const goals=bloomNutritionGoals();
  $("nutrition-date").textContent=new Date(date+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
  $("cal-total").textContent=Math.round(bloomNutritionTotals.calories).toLocaleString()+" kcal";
  const remaining=Number(goals.calories)-bloomNutritionTotals.calories;
  $("cal-remaining").textContent=Number(goals.calories)>0?(remaining>=0?remaining.toLocaleString()+" kcal remaining of "+Number(goals.calories).toLocaleString():Math.abs(remaining).toLocaleString()+" kcal over your goal"):"Add your own calorie goal below to track your daily progress.";
  $("cal-progress").style.width=Math.min(100,goals.calories>0?bloomNutritionTotals.calories/goals.calories*100:0)+"%";
  $("macro-summary").innerHTML=[["Protein","protein"],["Carbs","carbs"],["Fat","fats"],["Fibre","fibre"]].map(([label,key])=>'<div class="macro-item"><b>'+Math.round(bloomNutritionTotals[key]*10)/10+'g</b><span>'+label+' / '+(Number(goals[key])>0?Number(goals[key])+"g goal":"goal not set")+'</span><div class="week-track"><i style="width:'+Math.min(100,goals[key]>0?bloomNutritionTotals[key]/goals[key]*100:0)+'%"></i></div></div>').join("");
  $("meal-list").innerHTML=meals.map(m=>'<div class="entry"><span><b>'+esc(m.meal_type)+'</b><br>'+esc(m.name)+'<br><small>'+Math.round(Number(m.protein||0))+'g protein · '+Math.round(Number(m.carbs||0))+'g carbs · '+Math.round(Number(m.fats||0))+'g fat</small></span><b>'+Number(m.calories||0).toLocaleString()+' kcal</b></div>').join("")||"<p>No food logged today yet. Add your first meal above.</p>";
  $("saved-food-list").innerHTML=bloomFoodCache.map((f,i)=>'<div class="entry"><span><b>'+esc(f.name)+'</b><br><small>'+Number(f.calories||0)+' kcal · '+Number(f.protein||0)+'g protein · '+Number(f.carbs||0)+'g carbs · '+Number(f.fats||0)+'g fat</small></span><button type="button" class="secondary saved-food-add" data-food-id="'+i+'">Add to diary</button></div>').join("")||"<p>Your saved foods will appear here.</p>";
  const form=$("nutrition-goals-form"),current=bloomNutritionGoals();
  if(form)bloomNutrients.forEach(k=>{form.elements.namedItem(k).value=current[k]||""});
  const water=Number(user.user_metadata?.bloom_water?.[date]||0);
  if($("water-total"))$("water-total").textContent=(water/1000).toFixed(2)+" L";
  if($("water-progress"))$("water-progress").style.width=Math.min(100,water/2000*100)+"%";
}
function bind(page){
  if(page!=="nutrition"){
    const forms={habits:["habit-form",async f=>db.from("habits").insert({user_id:user.id,name:f.elements.namedItem("name").value.trim(),icon:f.elements.namedItem("icon").value.trim()})],workouts:["workout-form",async f=>db.from("workouts").insert({user_id:user.id,workout_date:today(),workout_type:f.elements.namedItem("type").value,duration_minutes:Number(f.elements.namedItem("duration").value)||0,notes:f.elements.namedItem("notes").value})],journal:["journal-form",async f=>db.from("journal_entries").insert({user_id:user.id,entry_date:today(),title:f.elements.namedItem("title").value,content:f.elements.namedItem("content").value})]};
    if(!forms[page])return;const [id,save]=forms[page];
    $(id).addEventListener("submit",async e=>{e.preventDefault();const result=await save(e.currentTarget);if(result.error)return toast(result.error.message);toast("Saved to your BLOOM space");show(page)});
    return;
  }
  $("nutrition-goals-form").addEventListener("submit",async e=>{
    e.preventDefault();const f=e.currentTarget,goals={};
    bloomNutrients.forEach(k=>goals[k]=Number(f.elements.namedItem(k).value)||0);
    const {data,error}=await db.auth.updateUser({data:{nutrition_goals:goals}});
    if(error)return toast(error.message);user=data.user;toast("Daily nutrition goals saved");loadMeals();
  });
  $("meal-form").addEventListener("submit",async e=>{
    e.preventDefault();const f=e.currentTarget;
    const result=await db.from("meals").insert({user_id:user.id,meal_date:today(),name:f.elements.namedItem("name").value.trim(),meal_type:f.elements.namedItem("type").value,calories:Number(f.elements.namedItem("calories").value)||0,protein:Number(f.elements.namedItem("protein").value)||0,carbs:Number(f.elements.namedItem("carbs").value)||0,fats:Number(f.elements.namedItem("fats").value)||0,fibre:Number(f.elements.namedItem("fibre").value)||0});
    if(result.error)return toast(result.error.message);toast("Food added to today's diary");show("nutrition");
  });
  $("saved-food-form").addEventListener("submit",async e=>{
    e.preventDefault();const f=e.currentTarget;
    const food={name:f.elements.namedItem("food_name").value.trim(),calories:Number(f.elements.namedItem("food_calories").value)||0,protein:Number(f.elements.namedItem("food_protein").value)||0,carbs:Number(f.elements.namedItem("food_carbs").value)||0,fats:Number(f.elements.namedItem("food_fats").value)||0,fibre:Number(f.elements.namedItem("food_fibre").value)||0};
    const foods=[...(user.user_metadata?.bloom_saved_foods||[]),food];
    const {data,error}=await db.auth.updateUser({data:{bloom_saved_foods:foods}});
    if(error)return toast(error.message);user=data.user;toast("Food saved to your library");show("nutrition");
  });
  $("saved-food-list").addEventListener("click",async e=>{
    const button=e.target.closest(".saved-food-add");if(!button)return;
    const food=bloomFoodCache[Number(button.dataset.foodId)];if(!food)return;
    const result=await db.from("meals").insert({user_id:user.id,meal_date:today(),name:food.name,meal_type:"Snack",calories:Number(food.calories)||0,protein:Number(food.protein)||0,carbs:Number(food.carbs)||0,fats:Number(food.fats)||0,fibre:Number(food.fibre)||0});
    if(result.error)return toast(result.error.message);toast("Saved food added to diary");loadMeals();
  });
  $("water-add-form").addEventListener("submit",async e=>{
    e.preventDefault();const ml=Number(e.currentTarget.elements.namedItem("water_ml").value)||0;if(ml<=0)return;
    const all={...(user.user_metadata?.bloom_water||{})},date=today();all[date]=Number(all[date]||0)+ml;
    const {data,error}=await db.auth.updateUser({data:{bloom_water:all}});
    if(error)return toast(error.message);user=data.user;toast("Water added");loadMeals();e.currentTarget.reset();
  });
}

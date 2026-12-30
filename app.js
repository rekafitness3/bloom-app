// BLOOM starter. Configure with your Supabase project URL and publishable/anon key.
const SUPABASE_URL = "https://uprbwnhterhlaljjhtrp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_EqB_M_7gfpW5y6ZqENXt_g_PljehNcD";
const $ = id => document.getElementById(id);
let db, user;
const today = () => new Date().toISOString().slice(0,10);
const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function notice(s){
 const el=$("auth-message");
 if(!el)return;
 el.textContent=s;
 el.className="hint auth-feedback";
 const isError=/failed|couldn't|could not|incorrect|don't match|doesn't match|not available|try again|error|invalid|hasn't been confirmed/i.test(String(s));
 if(isError)el.classList.add("is-error");
 el.setAttribute("role",isError?"alert":"status");
 el.setAttribute("aria-live","polite");
}
function toast(s){$("toast").textContent=s;$("toast").classList.remove("hidden");setTimeout(()=>$("toast").classList.add("hidden"),2600)}
// Keep the login alive between visits when the user chooses this device.
let bloomRememberLogin=true;
const bloomAuthStorage={
 getItem(key){return localStorage.getItem(key)||sessionStorage.getItem(key)},
 setItem(key,value){const target=bloomRememberLogin?localStorage:sessionStorage;const other=bloomRememberLogin?sessionStorage:localStorage;target.setItem(key,value);other.removeItem(key)},
 removeItem(key){localStorage.removeItem(key);sessionStorage.removeItem(key)}
};
function bloomFriendlyAuthError(error,action){
 const code=error?.code||error?.name||"";
 const message=(error?.message||"").toLowerCase();
 if(code==="invalid_credentials"||message.includes("invalid login credentials"))return "Incorrect email or password. Please check both fields and try again. If you cannot remember your password, choose “Forgot your password?”.";
 if(message.includes("email not confirmed"))return "Your email address hasn't been confirmed yet. Check your inbox for the BLOOM confirmation email.";
 if(message.includes("password should be")||message.includes("weak_password"))return "Please choose a stronger password with at least 8 characters.";
 if(message.includes("rate limit"))return "Too many attempts in a short time. Please wait a few minutes and try again.";
 if(message.includes("network")||message.includes("fetch"))return "BLOOM couldn't reach the sign-in service. Check your internet connection and try again.";
 return (action||"BLOOM couldn't complete that request.")+" "+(error?.message||"Please try again.");
}
if(!window.supabase?.createClient){
 notice("BLOOM couldn't load its secure sign-in service. Check your connection, then reload the page.");
}else if(SUPABASE_URL.startsWith("https://") && !SUPABASE_ANON_KEY.startsWith("PASTE_")){
 db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:bloomAuthStorage}});
 db.auth.getSession().then(({data,error})=>{if(error){notice("Please sign in again to continue: "+error.message);return;}if(data.session){user=data.session.user;openApp()}}).catch(error=>{notice("BLOOM couldn't restore your saved login. Please sign in again. "+(error?.message||""));});
}else notice("Setup needed: add your Supabase project URL and publishable key to app.js before signing in.");

$("auth-form").addEventListener("submit",async e=>{
 e.preventDefault();
 if(!db){notice("BLOOM's sign-in service isn't available. Reload the page and try again.");return;}
 const email=$("email").value.trim(),password=$("password").value;
 if(!email||!password){notice("Enter your email and password to sign in.");return;}
 const submit=$("auth-form").querySelector('button[type="submit"]');
 if(submit){submit.disabled=true;submit.textContent="Signing in…";}
 notice("Checking your BLOOM account…");
 bloomRememberLogin=$("stay-logged-in")?.checked!==false;
 try{
  const {data,error}=await db.auth.signInWithPassword({email,password});
  if(error){notice(bloomFriendlyAuthError(error,"Sign-in failed."));return;}
  if(!data?.user){notice("BLOOM couldn't confirm your account. Please check your details and try again.");return;}
  user=data.user;
  notice("Welcome back. Opening your BLOOM space…");
  openApp();
 }catch(error){notice(bloomFriendlyAuthError(error,"We couldn't complete sign-in."));}
 finally{if(submit){submit.disabled=false;submit.textContent="Sign in";}}
});

$("signup").addEventListener("click",async()=>{
 if(!db)return notice("BLOOM's sign-in service isn't available. Reload the page and try again.");
 const email=$("email").value.trim(),password=$("password").value;
 if(!email)return notice("Enter the email address you'd like to use for BLOOM first.");
 if(!password)return notice("Choose a password in the Password box first.");
 if(password.length<8)return notice("Please use a password with at least 8 characters.");
 const button=$("signup");button.disabled=true;button.textContent="Checking…";
 notice("Checking whether this email can be registered…");
 try{
  const {data,error}=await db.auth.signUp({email,password});
  if(error){notice(bloomFriendlyAuthError(error,"We couldn't create your account."));return;}
  if(data?.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0){
   notice("An account already exists with this email address. Please sign in instead, or use “Forgot your password?” if you can't remember your password.");
   return;
  }
  if(data?.session){
   user=data.user;notice("Your BLOOM account has been created. Opening your space…");openApp();
  }else{
   notice("Your account request has been accepted. Check your inbox for a confirmation email before signing in. If you've used this email before, try signing in instead.");
  }
 }catch(error){notice(bloomFriendlyAuthError(error,"We couldn't create your account."));}
 finally{button.disabled=false;button.textContent="Create account";}
});

// Expose a direct button handler as a fallback for mobile browsers.
window.bloomForgotPassword=async function(event){
 if(event){event.preventDefault();event.stopPropagation();}
 const button=$("forgot-password");
 const email=$("email").value.trim();
 if(!db){notice("BLOOM's sign-in service isn't available. Reload the page and try again.");return;}
 if(!email){notice("Enter your email address in the Email box first, then choose “Forgot your password?”.");$("email").focus();return;}
 if(button){button.disabled=true;button.textContent="Sending reset email…";}
 notice("Requesting your password reset email…");
 try{
  const {error}=await db.auth.resetPasswordForEmail(email);
  notice(error?bloomFriendlyAuthError(error,"We couldn't send the reset email."):"If an account is registered with that email, a password reset link will be sent. Check your inbox and spam folder.");
 }catch(error){notice(bloomFriendlyAuthError(error,"We couldn't send the reset email."));}
 finally{if(button){button.disabled=false;button.textContent="Forgot your password?";}}
};
$("cancel-password-reset").addEventListener("click",()=>{$("password-reset-form").classList.add("hidden");$("auth-form").classList.remove("hidden");$("signup").classList.remove("hidden");$("forgot-password").classList.remove("hidden");notice("You can sign in with your new password.");});
$("password-reset-form").addEventListener("submit",async e=>{
 e.preventDefault();
 if(!db)return notice("BLOOM's sign-in service isn't available. Reload the page and try again.");
 const password=$("new-password").value,confirm=$("confirm-password").value;
 if(password.length<8)return notice("Use at least 8 characters for your new password.");
 if(password!==confirm)return notice("Those passwords don't match. Please try again.");
 const button=$("password-reset-form").querySelector('button[type="submit"]');button.disabled=true;button.textContent="Updating…";
 try{
  const {error}=await db.auth.updateUser({password});
  if(error){notice(bloomFriendlyAuthError(error,"We couldn't update your password."));return;}
  $("password-reset-form").classList.add("hidden");$("auth-form").classList.remove("hidden");$("signup").classList.remove("hidden");$("forgot-password").classList.remove("hidden");$("password").value="";$("new-password").value="";$("confirm-password").value="";
  notice("Your password has been changed. You can now sign in.");
  await db.auth.signOut();
 }catch(error){notice(bloomFriendlyAuthError(error,"We couldn't update your password."));}
 finally{button.disabled=false;button.textContent="Update password";}
});
if(db)db.auth.onAuthStateChange((event)=>{
 if(event==="PASSWORD_RECOVERY"){
  $("auth-form").classList.add("hidden");$("signup").classList.add("hidden");$("forgot-password").classList.add("hidden");$("password-reset-form").classList.remove("hidden");notice("Reset link verified. Choose your new password below.");
 }
});


// Password-free email one-time-code sign-in.
$("email-code-toggle").addEventListener("click",()=>{
 $("auth-form").classList.add("hidden");
 $("signup").classList.add("hidden");
 $("forgot-password").classList.add("hidden");
 $("email-code-toggle").classList.add("hidden");
 $("email-code-form").classList.remove("hidden");
 $("email-code").value="";
 notice("Enter your email address above, then request a one-time sign-in code.");
});
$("cancel-email-code").addEventListener("click",()=>{
 $("email-code-form").classList.add("hidden");
 $("auth-form").classList.remove("hidden");
 $("signup").classList.remove("hidden");
 $("forgot-password").classList.remove("hidden");
 $("email-code-toggle").classList.remove("hidden");
 notice("Back to password sign-in.");
});
$("send-email-code").addEventListener("click",async()=>{
 if(!db)return notice("BLOOM's sign-in service isn't available. Reload the page and try again.");
 const email=$("email").value.trim();
 if(!email){notice("Enter your email address above first.");$("email").focus();return;}
 const button=$("send-email-code");button.disabled=true;button.textContent="Sending…";
 notice("Requesting your secure sign-in code…");
 try{
  const {error}=await db.auth.signInWithOtp({email,options:{shouldCreateUser:false}});
  if(error){notice(bloomFriendlyAuthError(error,"We couldn't send a sign-in code."));return;}
  notice("If this email belongs to a BLOOM account, a 6-digit sign-in code will arrive shortly. Check your inbox and spam folder.");
  $("email-code").focus();
 }catch(error){notice(bloomFriendlyAuthError(error,"We couldn't send a sign-in code."));}
 finally{button.disabled=false;button.textContent="Resend sign-in code";}
});
$("verify-email-code").addEventListener("click",async()=>{
 if(!db)return notice("BLOOM's sign-in service isn't available. Reload the page and try again.");
 const email=$("email").value.trim(),token=$("email-code").value.trim();
 if(!email)return notice("Enter the email address you requested the code for.");
 if(!/^\d{6}$/.test(token))return notice("Enter the 6-digit code from your email.");
 const button=$("verify-email-code");button.disabled=true;button.textContent="Verifying…";
 bloomRememberLogin=$("stay-logged-in")?.checked!==false;
 notice("Verifying your email code…");
 try{
  const {data,error}=await db.auth.verifyOtp({email,token,type:"email"});
  if(error){notice(bloomFriendlyAuthError(error,"That code couldn't be verified. Check it and try again, or request a new code."));return;}
  if(!data?.user){notice("BLOOM couldn't verify your account. Please request a new code.");return;}
  user=data.user;notice("Email verified. Opening your BLOOM space…");openApp();
 }catch(error){notice(bloomFriendlyAuthError(error,"We couldn't verify that code."));}
 finally{button.disabled=false;button.textContent="Verify code and sign in";}
});

$("logout").addEventListener("click",async()=>{await db.auth.signOut();location.reload()});
const templates={
today:`<div class="grid"><article class="card"><p class="eyebrow">A LITTLE CHECK-IN</p><h2>Your day, your pace.</h2><p>Small steps count. Choose one thing to make today feel good.</p><span class="pill">Daily progress</span></article><article class="card"><p class="eyebrow">TODAY'S FOCUS</p><h2>Make room to bloom</h2><p>Log a habit, move your body, nourish yourself, or take a moment to reset.</p></article><article class="card wide"><h2>Today's habits</h2><div id="today-habits">Loading…</div></article></div>`,
habits:`<div class="grid"><article class="card"><h2>Add a habit</h2><form id="habit-form" class="form"><label>Habit name<input name="name" required placeholder="e.g. Drink water"></label><label>Icon<input name="icon" placeholder="💧"></label><button class="primary">Add habit</button></form></article><article class="card"><h2>Your daily habits</h2><div id="habit-list">Loading…</div></article></div>`,
workouts:`<div class="grid"><article class="card"><h2>Workout diary</h2><form id="workout-form" class="form"><label>Workout type<select name="type"><option>Upper body</option><option>Lower body</option><option>Glutes</option><option>Cardio</option><option>Full body</option><option>Abs</option><option>Active recovery</option><option>Rest day</option></select></label><label>Duration (minutes)<input name="duration" type="number" min="0"></label><label>Notes<textarea name="notes" rows="3" placeholder="Exercises, sets, how it felt…"></textarea></label><button class="primary">Save workout</button></form></article><article class="card"><h2>Recent workouts</h2><div id="workout-list">Loading…</div></article></div>`,
nutrition:`<div class="grid"><article class="card"><h2>Food diary</h2><p>Log meals and nutrition. Food search and barcode lookup are future additions once a suitable free data source is integrated.</p><form id="meal-form" class="form"><label>Meal name<input name="name" required placeholder="e.g. Greek yoghurt and berries"></label><label>Meal type<select name="type"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option></select></label><label>Calories<input name="calories" type="number" min="0"></label><label>Protein (g)<input name="protein" type="number" min="0" step=".1"></label><label>Carbs (g)<input name="carbs" type="number" min="0" step=".1"></label><label>Fat (g)<input name="fats" type="number" min="0" step=".1"></label><button class="primary">Add meal</button></form></article><article class="card"><h2>Today's meals</h2><div id="meal-list">Loading…</div><div class="entry"><strong>Total calories</strong><strong class="metric" id="cal-total">0</strong></div></article></div>`,
journal:`<div class="grid"><article class="card"><h2>Your journal</h2><form id="journal-form" class="form"><label>Title<input name="title" placeholder="A little note…"></label><label>Entry<textarea name="content" rows="6" required placeholder="Write whatever is on your mind…"></textarea></label><button class="primary">Save entry</button></form></article><article class="card"><h2>Recent entries</h2><div id="journal-list">Loading…</div></article></div>`
};
function openApp(){
 try{
  if(!$("login")||!$("app")||!$("today-date")||!$("content"))throw new Error("The app screen could not be prepared.");
  $("today-date").textContent=new Date().toLocaleDateString("en-GB",{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
  loadTheme();
  bloomStartReminderChecks();
  show("today");
  $("login").classList.add("hidden");
  $("app").classList.remove("hidden");
 }catch(error){
  $("app")?.classList.add("hidden");
  $("login")?.classList.remove("hidden");
  notice("Your account signed in, but BLOOM couldn't open the dashboard. Please try refreshing. "+(error?.message||""));
  console.error("BLOOM could not open the app:",error);
 }
}
function show(page){document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("content").innerHTML=templates[page];$("page-title").textContent=({today:"A fresh start.",habits:"Little things add up.",workouts:"Move in your own way.",nutrition:"Nourish yourself.",journal:"A space for you."})[page];if(page==="habits")loadHabits();if(page==="workouts")loadWorkouts();if(page==="nutrition")loadMeals();if(page==="journal")loadJournal();bind(page)}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>show(b.dataset.page)));
async function loadHabits(){const {data,error}=await db.from("habits").select("id,name,icon").order("created_at");if(error)return toast(error.message);const {data:logs}=await db.from("habit_logs").select("habit_id").eq("completed_on",today()).eq("completed",true);const done=new Set((logs||[]).map(x=>x.habit_id));const html=(data||[]).map(h=>`<div class="entry habit-entry"><label><input type="checkbox" class="habit-tick" data-id="${h.id}" ${done.has(h.id)?"checked":""}> ${esc(h.icon||"♡")} ${esc(h.name)}</label><button type="button" class="delete-item" data-delete-habit="${h.id}" aria-label="Delete ${esc(h.name)}">Delete</button></div>`).join("")||"<p>No habits yet — add your first one.</p>";if($("habit-list"))$("habit-list").innerHTML=html;if($("today-habits"))$("today-habits").innerHTML=html;document.querySelectorAll(".habit-tick").forEach(c=>c.addEventListener("change",async()=>{const r=await db.from("habit_logs").upsert({user_id:user.id,habit_id:c.dataset.id,completed_on:today(),completed:c.checked},{onConflict:"habit_id,completed_on"});if(r.error)toast(r.error.message);else loadHabits()}))}
async function loadWorkouts(){const {data,error}=await db.from("workouts").select("*").order("workout_date",{ascending:false}).limit(30);if(error)return toast(error.message);$("workout-list").innerHTML=(data||[]).map(w=>`<div class="entry workout-entry"><span><b>${esc(w.workout_type)}</b><br>${esc(w.workout_date)} · ${w.duration_minutes||0} min${w.notes?`<br><small>${esc(w.notes)}</small>`:""}</span><button type="button" class="delete-item" data-delete-workout="${w.id}" aria-label="Delete ${esc(w.workout_type)} on ${esc(w.workout_date)}">Delete</button></div>`).join("")||"<p>No workouts logged yet.</p>"}
async function loadMeals(){const {data,error}=await db.from("meals").select("*").eq("meal_date",today()).order("created_at");if(error)return toast(error.message);let total=0;$("meal-list").innerHTML=(data||[]).map(m=>{total+=Number(m.calories||0);return `<div class="entry"><span><b>${esc(m.meal_type)}</b><br>${esc(m.name)}</span><span>${m.calories||0} kcal</span></div>`}).join("")||"<p>No meals logged today.</p>";$("cal-total").textContent=total.toLocaleString()}
async function loadJournal(){const {data,error}=await db.from("journal_entries").select("*").order("entry_date",{ascending:false}).limit(10);if(error)return toast(error.message);$("journal-list").innerHTML=(data||[]).map(e=>`<div class="entry"><span><b>${esc(e.title||"Journal entry")}</b><br><small>${esc(e.entry_date)}</small><br>${esc((e.content||"").slice(0,150))}</span></div>`).join("")||"<p>No entries yet.</p>"}

const BLOOM_PHOTO_DB="bloom-private-progress-photos";
function bloomPhotoStore(){
 return new Promise((resolve,reject)=>{const request=indexedDB.open(BLOOM_PHOTO_DB,1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("photos"))db.createObjectStore("photos",{keyPath:"id"});};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
}
async function bloomGetPhotos(){
 const database=await bloomPhotoStore();
 return new Promise((resolve,reject)=>{const request=database.transaction("photos","readonly").objectStore("photos").getAll();request.onsuccess=()=>resolve(request.result.sort((a,b)=>b.date.localeCompare(a.date)));request.onerror=()=>reject(request.error);});
}
async function bloomSavePhoto(photo){
 const database=await bloomPhotoStore();
 return new Promise((resolve,reject)=>{const request=database.transaction("photos","readwrite").objectStore("photos").put(photo);request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);});
}
async function bloomDeletePhoto(id){
 const database=await bloomPhotoStore();
 return new Promise((resolve,reject)=>{const request=database.transaction("photos","readwrite").objectStore("photos").delete(id);request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);});
}
async function bloomLoadPhotos(){
 const gallery=$("progress-photo-gallery");if(!gallery)return;
 try{const photos=await bloomGetPhotos();gallery.innerHTML=photos.length?photos.map(p=>'<article class="progress-photo"><img src="'+URL.createObjectURL(p.image)+'" alt="Progress photo from '+esc(p.date)+'"><div><b>'+esc(new Date(p.date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}))+'</b><p>'+esc(p.note||"Progress check-in")+'</p><button type="button" class="text-button" data-delete-photo="'+esc(p.id)+'">Delete photo</button></div></article>').join(""):'<p>No progress photos yet. Add your first check-in above.</p>';}
 catch(e){gallery.innerHTML="<p>Photos couldn't be loaded in this browser.</p>";}
}
function bind(page){if(page==="profile"){const enable=$("reminder-enable"),form=$("reminder-settings-form");enable?.addEventListener("click",bloomRequestNotifications);form?.addEventListener("submit",e=>{e.preventDefault();const data=new FormData(form),settings={workout_enabled:data.get("workout_enabled")==="on",workout_time:data.get("workout_time")||"18:00",food_enabled:data.get("food_enabled")==="on",food_time:data.get("food_time")||"20:00",water_enabled:data.get("water_enabled")==="on",water_time:data.get("water_time")||"14:00"};localStorage.setItem(bloomReminderStorageKey(),JSON.stringify(settings));toast("Reminder settings saved");});}const forms={habits:["habit-form",async f=>db.from("habits").insert({user_id:user.id,name:f.elements.namedItem("name").value.trim(),icon:f.elements.namedItem("icon").value.trim()})],workouts:["workout-form",async f=>db.from("workouts").insert({user_id:user.id,workout_date:today(),workout_type:f.elements.namedItem("type").value,duration_minutes:Number(f.elements.namedItem("duration").value)||0,notes:f.elements.namedItem("notes").value})],nutrition:["meal-form",async f=>db.from("meals").insert({user_id:user.id,meal_date:today(),name:f.elements.namedItem("name").value,meal_type:f.elements.namedItem("type").value,calories:Number(f.elements.namedItem("calories").value)||0,protein:Number(f.elements.namedItem("protein").value)||0,carbs:Number(f.elements.namedItem("carbs").value)||0,fats:Number(f.elements.namedItem("fats").value)||0,fibre:Number(f.elements.namedItem("fibre").value)||0})],journal:["journal-form",async f=>db.from("journal_entries").insert({user_id:user.id,entry_date:today(),title:f.elements.namedItem("title").value,content:f.elements.namedItem("content").value})]};if(forms[page]){const [id,save]=forms[page];$(id).addEventListener("submit",async e=>{e.preventDefault();const result=await save(e.currentTarget);if(result.error)return toast(result.error.message);toast("Saved to your BLOOM space");show(page)})}if(page==="habits"){$("habit-list").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-habit]");if(!b)return;if(!confirm("Delete this habit and its completion history?"))return;const id=b.dataset.deleteHabit;const logs=await db.from("habit_logs").delete().eq("habit_id",id).eq("user_id",user.id);if(logs.error)return toast(logs.error.message);const r=await db.from("habits").delete().eq("id",id).eq("user_id",user.id);if(r.error)return toast(r.error.message);toast("Habit deleted");loadHabits()})}if(page==="workouts"){$("workout-list").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-workout]");if(!b)return;if(!confirm("Delete this workout entry?"))return;const r=await db.from("workouts").delete().eq("id",b.dataset.deleteWorkout).eq("user_id",user.id);if(r.error)return toast(r.error.message);toast("Workout entry deleted");loadWorkouts()})}}

// BLOOM dashboard and progress overview upgrade
templates.today = '<div class="grid"><article class="card welcome wide"><div class="welcome-kicker"><span class="welcome-rule"></span><p class="eyebrow">YOUR PERSONAL WELLNESS SPACE</p></div><h2>Make today count.</h2><p>Train with purpose. Fuel your body. Build habits that last.</p><span class="welcome-index" aria-hidden="true">01 / DAILY OVERVIEW</span></article><article class="card dashboard-nutrition-card wide"><div class="card-heading"><div><p class="eyebrow">YOUR NUTRITION TODAY</p><h2>Daily fuel</h2><p>Calories and your three key macros, all in one place.</p></div><button class="text-button" data-go="nutrition">Open food diary ↗</button></div><div class="dashboard-macro-layout"><div class="macro-donut" id="dash-macro-donut" role="img" aria-label="Daily macronutrient breakdown"><div class="macro-donut-centre"><strong id="dash-calories">0</strong><span>kcal eaten</span><small id="dash-calorie-target">Set a calorie target</small></div></div><div class="dashboard-macro-legend"><div><i class="macro-dot protein"></i><span>Protein</span><b id="dash-protein">0g</b><small id="dash-protein-left">Set a target</small></div><div><i class="macro-dot carbs"></i><span>Carbs</span><b id="dash-carbs">0g</b><small id="dash-carbs-left">Set a target</small></div><div><i class="macro-dot fats"></i><span>Fat</span><b id="dash-fats">0g</b><small id="dash-fats-left">Set a target</small></div><p id="dash-macro-note">Log food to see your macro split.</p></div></div><div class="dashboard-quick-actions"><button class="primary" data-go="nutrition">＋ Log food</button><button class="secondary" data-go="workouts">＋ Log workout</button><button class="secondary" data-go="progress">View progress</button></div></article><article class="card stat-card"><p class="eyebrow">WORKOUTS THIS WEEK</p><div class="metric" id="dash-workouts">—</div><p>sessions completed</p></article><article class="card stat-card"><p class="eyebrow">HABITS COMPLETED</p><div class="metric" id="dash-habits">—</div><p id="dash-habit-caption">today</p></article><article class="card stat-card"><p class="eyebrow">MEALS LOGGED</p><div class="metric" id="dash-meals">—</div><p>today</p></article><article class="card stat-card dashboard-water-stat"><p class="eyebrow">WATER TODAY</p><div class="metric" id="dash-water">0.0 L</div><p id="dash-water-note">2.0 L daily guide</p><div class="week-track"><i id="dash-water-progress" style="width:0%"></i></div></article><article class="card wide"><div class="card-heading"><div><p class="eyebrow">YOUR DAILY ROUTINE</p><h2>Today habits</h2></div><button class="text-button" data-go="habits">Manage habits ↗</button></div><div id="today-habits">Loading…</div></article><article class="card wide"><div class="card-heading"><div><p class="eyebrow">A QUICK LOOK BACK</p><h2>Your last 7 days</h2></div><button class="text-button" data-go="progress">See progress ↗</button></div><div id="dashboard-week">Loading your activity…</div></article></div>';templates.progress = '<div class="progress-hub"><article class="card welcome wide"><p class="eyebrow">YOUR JOURNEY</p><h2>Progress, not perfection.</h2><p>See your strength, body measurements, habits and consistency together.</p><div class="progress-actions"><button type="button" class="primary" data-go="measurements">＋ Add check-in</button><button type="button" class="secondary" data-go="reports">View weekly report</button></div></article><section class="progress-stat-grid"><article class="card stat-card"><p class="eyebrow">WORKOUTS · 7 DAYS</p><div class="metric" id="progress-workouts">—</div><p>training sessions</p></article><article class="card stat-card"><p class="eyebrow">AVERAGE DAILY CALORIES</p><div class="metric" id="progress-calories">—</div><p>last seven days</p></article><article class="card stat-card"><p class="eyebrow">LATEST WEIGHT</p><div class="metric" id="progress-latest-weight">—</div><p id="progress-weight-change">Add your first check-in</p></article><article class="card stat-card"><p class="eyebrow">WAIST CHANGE</p><div class="metric" id="progress-waist-change">—</div><p>since first measurement</p></article></section><article class="card wide progress-trend-card"><div class="card-heading"><div><p class="eyebrow">BODY MEASUREMENTS</p><h2>Your trend over time</h2><p>Track weight, waist, hips, thigh and arm measurements.</p></div><button type="button" class="text-button" data-go="measurements">All measurements ↗</button></div><div id="progress-measurement-trend"><p class="empty-meal">Your measurement trend will appear after your first check-in.</p></div></article><article class="card wide"><p class="eyebrow">WEEKLY ACTIVITY</p><h2>Your movement and meals</h2><div id="progress-chart">Loading…</div></article><article class="card wide photo-tracker"><p class="eyebrow">YOUR PHOTO JOURNEY</p><h2>Progress photos</h2><p>Add private check-in photos to look back on your progress over time. Photos are stored only in this browser on this device.</p><form id="progress-photo-form" class="form photo-form"><label class="photo-upload-control"><span class="photo-upload-icon" aria-hidden="true">＋</span><span><b>Choose progress photo</b><small>Select an image from your device</small></span><input id="progress-photo-file" name="photo" type="file" accept="image/*" required></label><p class="photo-file-name" id="progress-photo-file-name">No photo selected yet</p><label>Date<input name="photo_date" type="date" required></label><label>Note (optional)<input name="note" maxlength="120" placeholder="e.g. Front check-in"></label><button class="primary">Save progress photo</button></form><div id="progress-photo-gallery" class="photo-gallery"><p>Your photos will appear here.</p></div></article></div>';
async function loadDashboard(){
 const end=today(), start=new Date(Date.now()-6*86400000).toISOString().slice(0,10);
 const [m,m7,w,h,l]=await Promise.all([db.from("meals").select("calories,protein,carbs,fats").eq("meal_date",end),db.from("meals").select("meal_date,calories").gte("meal_date",start).lte("meal_date",end),db.from("workouts").select("workout_date").gte("workout_date",start).lte("workout_date",end),db.from("habits").select("id"),db.from("habit_logs").select("habit_id").eq("completed_on",end).eq("completed",true)]);
 for(const r of [m,m7,w,h,l])if(r.error){toast(r.error.message);return}
 const meals=m.data||[], meals7=m7.data||[], workouts=w.data||[], habits=h.data||[], logs=l.data||[];
 const macro={protein:0,carbs:0,fats:0};meals.forEach(x=>Object.keys(macro).forEach(k=>macro[k]+=Number(x[k]||0)));
 const calories=meals.reduce((n,x)=>n+Number(x.calories||0),0),goals=bloomNutritionGoals(),target=Number(goals.calories)||0;
 $("dash-calories").textContent=Math.round(calories).toLocaleString("en-GB");$("dash-calorie-target").textContent=target?Math.round(calories/target*100)+"% of "+target.toLocaleString("en-GB")+" kcal target":"Set a calorie target in Nutrition";
 $("dash-protein").textContent=bloomFmt(macro.protein)+"g";$("dash-carbs").textContent=bloomFmt(macro.carbs)+"g";$("dash-fats").textContent=bloomFmt(macro.fats)+"g";
 [["protein",macro.protein],["carbs",macro.carbs],["fats",macro.fats]].forEach(([key,value])=>{const goal=Number(goals[key])||0,el=$("dash-"+key+"-left");if(el)el.textContent=goal?bloomFmt(Math.max(0,goal-value))+"g left": "No target set";});
 const macroKcal={protein:macro.protein*4,carbs:macro.carbs*4,fats:macro.fats*9},macroTotal=macroKcal.protein+macroKcal.carbs+macroKcal.fats;
 const p=macroTotal?macroKcal.protein/macroTotal*100:0,c=macroTotal?macroKcal.carbs/macroTotal*100:0;
 $("dash-macro-donut").style.background=macroTotal?"conic-gradient(#D98D9C 0 "+p+"%,#D9B66F "+p+"% "+(p+c)+"%,#83A98F "+(p+c)+"% 100%)":"conic-gradient(#e8e2dc 0 100%)";
 $("dash-macro-note").textContent=macroTotal?Math.round(calories)+" kcal logged · "+(target?Math.round(calories/target*100)+"% of calorie target":"target not set"):"Log food to see your macro split.";
 $("dash-workouts").textContent=workouts.length; $("dash-habits").textContent=logs.length+"/"+habits.length; $("dash-habit-caption").textContent=habits.length?"completed today":"add your first habits"; $("dash-meals").textContent=meals.length;
 const water=Number(user.user_metadata?.bloom_water?.[end]||0),waterTarget=2000;$("dash-water").textContent=(water/1000).toFixed(1)+" L";$("dash-water-note").textContent=Math.max(0,waterTarget-water).toLocaleString("en-GB")+" ml to 2.0 L guide";$("dash-water-progress").style.width=Math.min(100,water/waterTarget*100)+"%";
 const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d.toISOString().slice(0,10)});
 $("dashboard-week").innerHTML=days.map(d=>{const n=workouts.filter(x=>x.workout_date===d).length,k=meals7.filter(x=>x.meal_date===d).reduce((v,x)=>v+Number(x.calories||0),0);return '<div class="week-day dashboard-week-day"><span>'+new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short"})+'</span><div class="dashboard-week-food"><div class="week-track"><i style="width:'+(target?Math.min(100,k/target*100):k?100:0)+'%"></i></div><small>'+ (k?Math.round(k).toLocaleString("en-GB")+' kcal':'No food logged')+'</small></div><b>'+(n?(n===1?'1 workout':n+' workouts'):'—')+'</b></div>'}).join("");
}
async function loadProgress(){
 const start=new Date(Date.now()-6*86400000).toISOString().slice(0,10),end=today();
 const [w,m]=await Promise.all([db.from("workouts").select("workout_date").gte("workout_date",start).lte("workout_date",end),db.from("meals").select("meal_date,calories").gte("meal_date",start).lte("meal_date",end)]); if(w.error||m.error)return toast((w.error||m.error).message);
 const workouts=w.data||[], meals=m.data||[], days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d.toISOString().slice(0,10)});
 $("progress-workouts").textContent=workouts.length; $("progress-calories").textContent=Math.round(meals.reduce((n,x)=>n+Number(x.calories||0),0)/7).toLocaleString();
 const checks=(bloomMeta("bloom_measurements",[])||[]).slice().filter(x=>x.date).sort((a,b)=>a.date.localeCompare(b.date));
 const weightRows=checks.filter(x=>x.weight!==""&&x.weight!=null&&Number.isFinite(Number(x.weight))),waistRows=checks.filter(x=>x.waist!==""&&x.waist!=null&&Number.isFinite(Number(x.waist)));
 const latestWeight=weightRows[weightRows.length-1],firstWeight=weightRows[0],latestWaist=waistRows[waistRows.length-1],firstWaist=waistRows[0];
 $("progress-latest-weight").textContent=latestWeight?bloomFmt(latestWeight.weight)+" kg":"—";
 $("progress-weight-change").textContent=weightRows.length>1?((Number(latestWeight.weight)-Number(firstWeight.weight)>0?"+":"")+bloomFmt(Number(latestWeight.weight)-Number(firstWeight.weight))+" kg since first check-in"):"Add another check-in to see your trend";
 $("progress-waist-change").textContent=waistRows.length>1?((Number(latestWaist.waist)-Number(firstWaist.waist)>0?"+":"")+bloomFmt(Number(latestWaist.waist)-Number(firstWaist.waist))+" cm"):"—";
 const trend=$("progress-measurement-trend");
 if(trend){const rows=weightRows.slice(-8),values=rows.map(x=>Number(x.weight)),min=Math.min(...values),max=Math.max(...values),range=Math.max(1,max-min);trend.innerHTML=rows.length?'<div class="progress-trend-summary"><span>'+bloomDateLabel(rows[0].date,{day:"numeric",month:"short"})+'</span><b>'+bloomFmt(rows[0].weight)+' kg</b><span class="progress-trend-spacer"></span><span>'+bloomDateLabel(rows[rows.length-1].date,{day:"numeric",month:"short"})+'</span><b>'+bloomFmt(rows[rows.length-1].weight)+' kg</b></div><div class="progress-weight-chart">'+rows.map(x=>'<div class="progress-weight-point"><span>'+bloomFmt(x.weight)+'</span><i style="height:'+Math.max(12,((Number(x.weight)-min)/range)*100)+'%"></i><small>'+bloomDateLabel(x.date,{day:"numeric",month:"short"})+'</small></div>').join("")+'</div>':'<p class="empty-meal">Your weight trend will appear after your first check-in.</p>';} 
 $("progress-chart").innerHTML=days.map(d=>{const n=workouts.filter(x=>x.workout_date===d).length,k=meals.filter(x=>x.meal_date===d).reduce((v,x)=>v+Number(x.calories||0),0);return '<div class="activity-row"><span>'+new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric"})+'</span><div class="activity-bars"><div class="activity-bar"><i style="width:'+Math.min(n*50,100)+'%"></i></div><small>'+(n?n+" workout(s)":"No workout logged")+'</small><div class="activity-bar food"><i style="width:'+(k?Math.min(k/25,100):0)+'%"></i></div><small>'+(k?k.toLocaleString()+" kcal":"No food logged")+'</small></div></div>'}).join("");
  bloomLoadPhotos();
}
function show(page){document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("content").innerHTML=templates[page];$("page-title").textContent=({today:"Your dashboard.",progress:"Your progress.",habits:"Little things add up.",workouts:"Move in your own way.",nutrition:"Nourish yourself.",journal:"A space for you.",profile:"My profile."})[page];if(page==="today"){loadHabits();loadDashboard()}if(page==="progress")loadProgress();if(page==="habits")loadHabits();if(page==="workouts")loadWorkouts();if(page==="nutrition")loadMeals();if(page==="journal")loadJournal();if(page==="profile")loadProfile();bind(page);if(page==="profile")bloomInitReminderForm();document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)))}


templates.profile = '<div class="grid"><article class="card wide welcome"><p class="eyebrow">YOUR BLOOM ACCOUNT</p><h2>Your space, your style.</h2><p>Personalise how BLOOM looks and manage the details on your account.</p></article><article class="card"><p class="eyebrow">PROFILE DETAILS</p><h2>About you</h2><form id="profile-form" class="form"><label>Display name<input name="display_name" id="profile-name" maxlength="60" placeholder="What should we call you?"></label><label>Email address<input id="profile-email" type="email" disabled></label><button class="primary">Save profile</button></form></article><article class="card"><p class="eyebrow">MAKE IT YOURS</p><h2>Choose your theme</h2><p>Your colour choice is saved on this device for your account.</p><div class="theme-options"><button type="button" class="theme-choice" data-theme="bloom"><span class="swatches"><i></i><i></i><i></i></span><b>Blush Bloom</b><small>Soft pink, cream & cocoa</small></button><button type="button" class="theme-choice" data-theme="sage"><span class="swatches"><i></i><i></i><i></i></span><b>Sage Garden</b><small>Muted green & warm ivory</small></button><button type="button" class="theme-choice" data-theme="lavender"><span class="swatches"><i></i><i></i><i></i></span><b>Lavender Haze</b><small>Soft lilac & plum</small></button><button type="button" class="theme-choice" data-theme="midnight"><span class="swatches"><i></i><i></i><i></i></span><b>Midnight Cocoa</b><small>Deep brown & warm rose</small></button><button type="button" class="theme-choice" data-theme="espresso"><span class="swatches"><i></i><i></i><i></i></span><b>Espresso Club</b><small>Mocha, oat & brushed gold</small></button><button type="button" class="theme-choice" data-theme="performance"><span class="swatches"><i></i><i></i><i></i></span><b>Onyx Performance</b><small>Black, graphite & silver</small></button></div></article><article class="card"><p class="eyebrow">PASSWORD & SECURITY</p><h2>Change your password</h2><p>Update the password you use to sign in to BLOOM.</p><form id="change-password-form" class="form"><label>New password<input id="profile-new-password" name="new_password" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></label><label>Confirm new password<input id="profile-confirm-password" name="confirm_password" type="password" autocomplete="new-password" minlength="8" required placeholder="Enter it again"></label><button class="primary" type="submit">Update password</button><p class="hint" id="password-change-message" aria-live="polite"></p></form></article><article class="card wide reminder-settings-card"><p class="eyebrow">STAY ON TRACK</p><h2>Notifications & reminders</h2><p>Choose gentle reminders for your daily routine.</p><div class="reminder-permission-row"><span id="reminder-permission-status" class="reminder-status">Notifications are not enabled yet.</span><button type="button" class="primary" id="reminder-enable">Enable notifications</button></div><form id="reminder-settings-form" class="reminder-settings-form"><div class="reminder-setting"><label><input type="checkbox" name="workout_enabled"> <span><b>Workout check-in</b><small>“Have you fitted your workout in today?”</small></span></label><input type="time" name="workout_time" value="18:00" aria-label="Workout reminder time"></div><div class="reminder-setting"><label><input type="checkbox" name="food_enabled"> <span><b>Food diary reminder</b><small>“Don't forget to track your food.”</small></span></label><input type="time" name="food_time" value="20:00" aria-label="Food diary reminder time"></div><div class="reminder-setting"><label><input type="checkbox" name="water_enabled"> <span><b>Water reminder</b><small>“Take a moment to drink some water.”</small></span></label><input type="time" name="water_time" value="14:00" aria-label="Water reminder time"></div><button class="secondary" type="submit">Save reminder settings</button></form><p class="reminder-note">For now, BLOOM checks reminder times while the app is open. On iPhone, install BLOOM on your Home Screen and allow notifications. Reliable alerts while the app is fully closed will need a background push service in a later upgrade.</p></article><article class="card wide"><p class="eyebrow">ACCOUNT</p><h2>Your BLOOM account</h2><p>Your personal entries are connected to the account you signed in with.</p><button class="secondary" id="profile-signout" type="button">Sign out</button></article></div>';

// BLOOM local reminder preferences and foreground notifications.
function bloomReminderDefaults(){return {workout_enabled:false,workout_time:"18:00",food_enabled:false,food_time:"20:00",water_enabled:false,water_time:"14:00"};}
function bloomReminderStorageKey(){return "bloom_reminders_"+(user?.id||"guest");}
function bloomGetReminderSettings(){try{return {...bloomReminderDefaults(),...JSON.parse(localStorage.getItem(bloomReminderStorageKey())||"{}")};}catch(e){return bloomReminderDefaults();}}
function bloomInitReminderForm(){
 const form=$("reminder-settings-form");if(!form)return;
 const settings=bloomGetReminderSettings();
 ["workout_enabled","food_enabled","water_enabled"].forEach(k=>form.elements.namedItem(k).checked=!!settings[k]);
 ["workout_time","food_time","water_time"].forEach(k=>form.elements.namedItem(k).value=settings[k]||bloomReminderDefaults()[k]);
 const status=$("reminder-permission-status"),button=$("reminder-enable");
 if(!("Notification" in window)){status.textContent="This browser does not support notifications.";button.disabled=true;}
 else if(Notification.permission==="granted"){status.textContent="Notifications are allowed on this device.";button.textContent="Notifications enabled";}
 else if(Notification.permission==="denied"){status.textContent="Notifications are blocked in browser settings. Allow them there to use reminders.";button.textContent="Permission blocked";}
 else{status.textContent="Choose Enable notifications to allow BLOOM to send reminders.";button.textContent="Enable notifications";}
}
async function bloomRequestNotifications(){
 const status=$("reminder-permission-status");
 if(!("Notification" in window)){if(status)status.textContent="This browser does not support notifications.";return;}
 try{
  const permission=await Notification.requestPermission();
  if(status)status.textContent=permission==="granted"?"Notifications are allowed on this device.":permission==="denied"?"Notifications were blocked. Change this in your browser settings.":"Permission was not granted.";
  const button=$("reminder-enable");if(button&&permission==="granted")button.textContent="Notifications enabled";
  if(permission==="granted")bloomCheckReminders();
 }catch(e){if(status)status.textContent="BLOOM couldn't request notification permission in this browser.";}
}
function bloomCheckReminders(){
 if(!user||!("Notification" in window)||Notification.permission!=="granted")return;
 const settings=bloomGetReminderSettings(),now=new Date(),time=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
 const day=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
 const items=[["workout_enabled","workout_time","Workout check-in","Have you fitted your workout in today?"],["food_enabled","food_time","Food diary reminder","Don't forget to track your food."],["water_enabled","water_time","A little water break","Take a moment to drink some water."]];
 items.forEach(([enabledKey,timeKey,title,body])=>{
  if(!settings[enabledKey]||settings[timeKey]!==time)return;
  const firedKey="bloom_reminder_fired_"+user.id+"_"+day+"_"+timeKey;
  if(localStorage.getItem(firedKey)===day)return;
  try{const n=new Notification(title,{body,tag:firedKey,icon:"./icon-192.png"});n.onclick=()=>{window.focus();n.close();};localStorage.setItem(firedKey,day);}catch(e){console.warn("BLOOM notification:",e);}
 });
}
function bloomStartReminderChecks(){
 if(window.bloomReminderInterval)return;
 bloomCheckReminders();
 window.bloomReminderInterval=window.setInterval(bloomCheckReminders,30000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)bloomCheckReminders();});
}

function applyTheme(theme){const allowed=["bloom","sage","lavender","midnight","espresso","performance","studio","terracotta"];const selected=allowed.includes(theme)?theme:"bloom";document.documentElement.dataset.theme=selected;if(user)localStorage.setItem("bloom-theme-"+user.id,selected);}
function loadTheme(){applyTheme(user?localStorage.getItem("bloom-theme-"+user.id)||"bloom":"bloom");}
async function loadProfile(){const metadata=user.user_metadata||{};const name=$("profile-name");if(name)name.value=metadata.display_name||"";const email=$("profile-email");if(email)email.value=user.email||"";document.querySelectorAll(".theme-choice").forEach(b=>{b.classList.toggle("selected",b.dataset.theme===(localStorage.getItem("bloom-theme-"+user.id)||"bloom"));b.addEventListener("click",()=>{applyTheme(b.dataset.theme);document.querySelectorAll(".theme-choice").forEach(x=>x.classList.toggle("selected",x===b));toast("Theme updated");});});$("profile-form").addEventListener("submit",async e=>{e.preventDefault();const display_name=e.currentTarget.display_name.value.trim();const {data,error}=await db.auth.updateUser({data:{display_name}});if(error)return toast(error.message);user=data.user;toast("Profile saved");});$("change-password-form").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget;const password=form.new_password.value;const confirmation=form.confirm_password.value;const message=$("password-change-message");if(password.length<8){message.textContent="Please use at least 8 characters.";return;}if(password!==confirmation){message.textContent="Your passwords don't match. Please try again.";return;}const button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent="Updating…";message.textContent="";try{const {data,error}=await db.auth.updateUser({password});if(error){message.textContent="Couldn't update your password: "+error.message;return;}user=data.user;form.reset();message.textContent="Your password has been changed successfully.";toast("Password updated");}catch(error){message.textContent="Couldn't update your password. Please try again.";}finally{button.disabled=false;button.textContent="Update password";}});$("profile-signout").addEventListener("click",async()=>{await db.auth.signOut();location.reload();});}


document.getElementById("profile-shortcut").addEventListener("click",()=>show("profile"));
function bloomSetMobileMenu(open){
 const sidebar=document.querySelector(".sidebar"),backdrop=$("mobile-menu-backdrop"),toggle=$("mobile-menu-toggle");
 if(!sidebar||!backdrop||!toggle)return;
 sidebar.classList.toggle("mobile-open",open);
 backdrop.classList.toggle("active",open);
 toggle.classList.toggle("is-open",open);
 toggle.setAttribute("aria-expanded",String(open));
 toggle.setAttribute("aria-label",open?"Close navigation":"Open navigation");
 document.body.classList.toggle("menu-open",open);
}
$("mobile-menu-toggle").addEventListener("click",()=>bloomSetMobileMenu(!$("mobile-menu-toggle").classList.contains("is-open")));
const mobileMenuBackdrop=$("mobile-menu-backdrop");if(mobileMenuBackdrop)mobileMenuBackdrop.addEventListener("click",()=>bloomSetMobileMenu(false));
document.querySelectorAll(".sidebar .nav").forEach(button=>button.addEventListener("click",()=>bloomSetMobileMenu(false)));
document.addEventListener("keydown",event=>{if(event.key==="Escape")bloomSetMobileMenu(false);});



// BLOOM nutrition diary: searchable foods, portion calculator and daily calorie target.
templates.nutrition = '<div class="nutrition-page">'+
'<section class="card nutrition-hero"><div class="nutrition-hero-top"><div><p class="eyebrow">YOUR DAILY FOOD DIARY</p><h2>Eat well. Track simply.</h2><p>Choose foods, set your portions and watch your daily totals update.</p></div><div class="nutrition-date" id="nutrition-date"></div></div>'+
'<div class="nutrition-calorie-row"><div><span class="eyebrow">CALORIES EATEN</span><div class="nutrition-big-number" id="cal-total">0</div><span class="nutrition-unit">kcal today</span></div><div class="nutrition-goal-display"><span class="eyebrow">DAILY TARGET</span><strong id="cal-goal-display">Not set</strong><span id="cal-remaining">Set your daily target below</span></div></div><div class="nutrition-progress"><i id="cal-progress" style="width:0%"></i></div><div id="macro-summary" class="nutrition-macros"></div></section>'+
'<section class="nutrition-columns"><article class="card nutrition-add-card"><p class="eyebrow">ADD WHAT YOU HAVE EATEN</p><h2>Find a food</h2><p>Search foods, then enter the amount you actually ate.</p><form id="food-search-form" class="nutrition-search"><input name="query" placeholder="Search e.g. oats, yoghurt, chicken" required><button class="primary">Search foods</button></form><div class="barcode-tools"><div class="scanner-heading"><div><b>Scan a product</b><small>Use your camera for a barcode, or type the numbers below.</small></div><span class="scanner-ready" id="scanner-indicator">Ready</span></div><button type="button" class="secondary scanner-start" id="barcode-start"><span aria-hidden="true">▦</span> Open barcode scanner</button><div id="barcode-camera" class="scanner-camera hidden"><div class="scanner-video-wrap"><video id="barcode-video" playsinline muted></video><div class="scanner-frame" aria-hidden="true"></div></div><p class="scanner-live" id="scanner-live">Camera opening…</p><button type="button" class="text-button" id="barcode-stop">Close scanner</button></div><div class="barcode-manual"><input id="barcode-input" inputmode="numeric" autocomplete="off" placeholder="Enter barcode number"><button type="button" class="secondary" id="barcode-lookup">Find product</button></div><p id="barcode-status" class="nutrition-hint" aria-live="polite">The scanner will show a live camera preview when ready. QR codes only work when they contain a product barcode or product code.</p></div><div class="food-search-feedback"><div><b>Search food database</b><small>Search by food or product name.</small></div><p id="food-search-status" class="nutrition-hint" aria-live="polite">Food information is provided by Open Food Facts. Check packaging for the most accurate values.</p></div><div id="portion-panel" class="portion-panel hidden"><div class="selected-food"><div><span class="eyebrow">SELECTED FOOD</span><h3 id="selected-food-name"></h3><small id="portion-basis-note">Nutrition calculated per 100g</small></div><button type="button" class="text-button" id="change-food">Change</button></div><label class="portion-label">How much did you have?<div class="portion-input-row"><input id="portion-grams" type="number" min="0.1" step="any" value="100"><select id="portion-unit" aria-label="Measurement unit"><option value="g">g</option><option value="ml">ml</option></select></div></label><label class="meal-type-label">Add to<select id="portion-meal-type"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option></select></label><div id="portion-nutrition" class="portion-nutrition"></div><div class="portion-actions"><button type="button" class="primary" id="add-selected-food">Add portion to diary</button><button type="button" class="secondary" id="save-selected-food">♡ Save food</button></div></div><div id="food-search-results" class="food-results" aria-live="polite"></div>'+
''+
'<details class="manual-food-details"><summary>Cannot find your food? Enter it manually</summary><form id="manual-meal-form" class="manual-food-grid"><label>Food name<input name="name" required placeholder="e.g. Homemade chicken wrap"></label><label>Calories for amount eaten<input name="calories" type="number" min="0" required></label><label>Protein (g)<input name="protein" type="number" min="0" step=".1"></label><label>Carbs (g)<input name="carbs" type="number" min="0" step=".1"></label><label>Fat (g)<input name="fats" type="number" min="0" step=".1"></label><label>Meal<select name="type"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option></select></label><button class="primary">Add food</button></form></details></article>'+
'<article class="card nutrition-goal-card"><p class="eyebrow">YOUR DAILY TARGET</p><h2>How much do you want to eat a day?</h2><p>Set your calorie target here. Change it whenever you need.</p><form id="nutrition-goals-form" class="goal-form"><label>Daily calories (kcal)<input name="calories" type="number" min="1" max="10000" step="1" placeholder="e.g. 2000" required></label><p class="macro-calorie-check" id="macro-calorie-check" aria-live="polite">Enter calories to calculate your starting macros.</p><div class="goal-macros"><label>Protein (g)<input name="protein" type="number" min="0" max="500" step=".1"></label><label>Carbs (g)<input name="carbs" type="number" min="0" max="1000" step=".1"></label><label>Fat (g)<input name="fats" type="number" min="0" max="500" step=".1"></label></div><p class="nutrition-hint">Starting split: 30% protein · 40% carbs · 30% fat. Change any macro and BLOOM will rebalance the other two.</p><button class="secondary">Save daily target</button></form></article></section>'+
'<section class="card nutrition-diary-card"><div class="card-heading"><div><p class="eyebrow">YOUR DAY AT A GLANCE</p><h2>Food diary</h2><p>Choose a meal below and log what you ate.</p></div><span class="pill" id="diary-item-count">0 foods</span></div><div id="meal-list" class="meal-groups"></div></section>'+
'<section class="card saved-foods-card"><div class="card-heading"><div><p class="eyebrow">YOUR GO-TO FOODS</p><h2>Saved favourites</h2><p>Keep the foods you eat often close by, then add them in seconds.</p></div><span class="pill" id="food-favourite-count">0 saved</span></div><div id="food-favourites-list" class="food-favourites-list"><p class="empty-meal">Save a food from the portion calculator and it will appear here.</p></div></section>'+
'<section class="card water-card"><div><p class="eyebrow">HYDRATION</p><h2>Water today</h2><strong id="water-total">0.00 L</strong><div class="nutrition-progress"><i id="water-progress" style="width:0%"></i></div></div><form id="water-add-form" class="water-add-form"><label>Add water (ml)<input name="water_ml" type="number" min="1" placeholder="250" required></label><button class="secondary">Add water</button></form></section></div>';

let bloomSelectedFood = null;
const bloomNutrients = ["calories","protein","carbs","fats","fibre"];
function bloomNutritionGoals(){return Object.assign({calories:0,protein:0,carbs:0,fats:0,fibre:0},user?.user_metadata?.nutrition_goals||{});}
function bloomProductNutrients(p){const n=p.nutriments||{},ml=["energy-kcal_100ml","proteins_100ml","carbohydrates_100ml","fat_100ml"].every(k=>n[k]!==undefined&&n[k]!==null&&n[k]!=="");const suffix=ml?"_100ml":"_100g";return {calories:Number(n["energy-kcal"+suffix]??(Number(n["energy-kj"+suffix]||0)/4.184))||0,protein:Number(n["proteins"+suffix])||0,carbs:Number(n["carbohydrates"+suffix])||0,fats:Number(n["fat"+suffix])||0,fibre:Number(n["fiber"+suffix]??n["fibres"+suffix])||0,unit:ml?"ml":"g"};}
function bloomPortion(food,amount){const f=Math.max(0,Number(amount)||0)/100;return Object.fromEntries(bloomNutrients.map(k=>[k,Math.round((Number(food[k])||0)*f*100)/100]));}
function bloomFmt(n){return (Math.round(Number(n||0)*10)/10).toLocaleString("en-GB");}
const BLOOM_MACRO_SPLIT={protein:30,carbs:40,fats:30};
function bloomMacroCalories(m){return Number(m.protein||0)*4+Number(m.carbs||0)*4+Number(m.fats||0)*9;}
function bloomMacroValues(calories,fixedKey=null,fixedValue=null){
 const kcal=Math.max(0,Number(calories)||0),keys=["protein","carbs","fats"],energy={protein:4,carbs:4,fats:9},out={};
 if(!fixedKey){keys.forEach(k=>out[k]=Math.round(kcal*(BLOOM_MACRO_SPLIT[k]/100)/energy[k]*10)/10);return out;}
 const fixed=Math.max(0,Number(fixedValue)||0);out[fixedKey]=fixed;
 const remaining=Math.max(0,kcal-fixed*energy[fixedKey]),others=keys.filter(k=>k!==fixedKey);
 const weight=others.reduce((n,k)=>n+BLOOM_MACRO_SPLIT[k],0)||1;
 others.forEach(k=>out[k]=Math.round(remaining*(BLOOM_MACRO_SPLIT[k]/weight)/energy[k]*10)/10);
 return out;
}
function bloomUpdateGoalMacros(changedKey=null){
 const form=$("nutrition-goals-form");if(!form)return;
 const kcal=Number(form.elements.namedItem("calories").value)||0;
 if(kcal<=0)return;
 const values=bloomMacroValues(kcal,changedKey,changedKey?form.elements.namedItem(changedKey).value:null);
 ["protein","carbs","fats"].forEach(k=>{if(k!==changedKey)form.elements.namedItem(k).value=values[k].toFixed(1);});
 const current={};["protein","carbs","fats"].forEach(k=>current[k]=Number(form.elements.namedItem(k).value)||0);
 const total=bloomMacroCalories(current),hint=$("macro-calorie-check");
 if(hint){hint.textContent="Macros provide "+Math.round(total)+" of "+Math.round(kcal)+" kcal";hint.classList.toggle("is-balanced",Math.abs(total-kcal)<=2);hint.classList.toggle("is-unbalanced",Math.abs(total-kcal)>2);}
}
function bloomValidateFoodMacros(calories,protein,carbs,fats){
 const kcal=Math.max(0,Number(calories)||0),macroKcal=bloomMacroCalories({protein,carbs,fats});
 const tolerance=Math.max(15,kcal*.10);
 return {valid:Math.abs(kcal-macroKcal)<=tolerance,macroKcal,difference:Math.abs(kcal-macroKcal),tolerance};
}
async function loadMeals(){
 const date=today(),r=await db.from("meals").select("*").eq("meal_date",date).order("created_at");if(r.error)return toast(r.error.message);
 const meals=r.data||[],totals={calories:0,protein:0,carbs:0,fats:0,fibre:0},goals=bloomNutritionGoals();
 meals.forEach(m=>bloomNutrients.forEach(k=>totals[k]+=Number(m[k]||0)));
 const target=Number(goals.calories)||0;
 $("nutrition-date").textContent=new Date(date+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
 $("cal-total").textContent=Math.round(totals.calories).toLocaleString("en-GB");$("cal-goal-display").textContent=target?target.toLocaleString("en-GB")+" kcal":"Not set";
 $("cal-remaining").textContent=target?(target>=totals.calories?Math.round(target-totals.calories).toLocaleString("en-GB")+" kcal left":Math.round(totals.calories-target).toLocaleString("en-GB")+" kcal over target"):"Add your daily calorie target";
 $("cal-progress").style.width=Math.min(100,target?totals.calories/target*100:0)+"%";
 $("macro-summary").innerHTML=[["Protein","protein"],["Carbs","carbs"],["Fat","fats"]].map(([l,k])=>'<div class="macro-item"><b>'+bloomFmt(totals[k])+'g</b><span>'+l+(goals[k]?' / '+bloomFmt(goals[k])+'g':'')+'</span>'+(goals[k]?'<div class="week-track"><i style="width:'+Math.min(100,totals[k]/goals[k]*100)+'%"></i></div>':'')+'</div>').join("");
 const savedPortions=user.user_metadata?.bloom_meal_nutrition||{};
 $("meal-list").innerHTML=["Breakfast","Lunch","Dinner","Snack"].map(type=>{const items=meals.filter(m=>(m.meal_type||"Snack").toLowerCase()===type.toLowerCase());return '<div class="meal-group"><div class="meal-group-heading"><h3>'+type+'</h3><span>'+items.reduce((n,m)=>n+Number(m.calories||0),0).toLocaleString("en-GB")+' kcal</span></div>'+(items.map(m=>{const p=savedPortions[m.id];return '<div class="meal-entry"><div><b>'+esc(m.name)+'</b><small>'+bloomFmt(m.protein)+'g protein · '+bloomFmt(m.carbs)+'g carbs · '+bloomFmt(m.fats)+'g fat</small>'+(p?'<div class="portion-edit"><label>Amount <input type="number" min="1" step="1" value="'+p.grams+'" data-edit-grams="'+m.id+'"> g</label><button type="button" class="text-button" data-update-portion="'+m.id+'">Update</button></div>':'')+'</div><div class="meal-entry-actions"><strong>'+Math.round(Number(m.calories||0)).toLocaleString("en-GB")+' kcal</strong><button type="button" class="text-button" data-edit-food="'+m.id+'">Edit nutrition</button><button type="button" class="text-button delete-food-button" data-delete-food="'+m.id+'">Delete</button></div></div>'}).join("")||'<p class="empty-meal">Nothing added yet</p>')+'</div>'}).join("");
 $("diary-item-count").textContent=meals.length+" "+(meals.length===1?"food":"foods");
 const f=$("nutrition-goals-form");f.elements.namedItem("calories").value=goals.calories||"";const hasSavedMacros=["protein","carbs","fats"].some(k=>Number(goals[k])>0);const initialMacros=hasSavedMacros?goals:bloomMacroValues(goals.calories);["protein","carbs","fats"].forEach(k=>f.elements.namedItem(k).value=Number(initialMacros[k]||0).toFixed(1));const macroCheck=$("macro-calorie-check");if(macroCheck&&goals.calories){const actual=bloomMacroCalories(initialMacros);macroCheck.textContent="Macros provide "+Math.round(actual)+" of "+Math.round(goals.calories)+" kcal";macroCheck.classList.toggle("is-balanced",Math.abs(actual-goals.calories)<=2);macroCheck.classList.toggle("is-unbalanced",Math.abs(actual-goals.calories)>2);}
 const water=Number(user.user_metadata?.bloom_water?.[date]||0);$("water-total").textContent=(water/1000).toFixed(2)+" L";$("water-progress").style.width=Math.min(100,water/2000*100)+"%";
 bloomRenderFoodFavourites();
}
function bloomFoodFavourites(){return Array.isArray(user?.user_metadata?.bloom_food_favourites)?user.user_metadata.bloom_food_favourites:[];}
function bloomRenderFoodFavourites(){
 const host=$("food-favourites-list");if(!host)return;
 const foods=bloomFoodFavourites();
 $("food-favourite-count").textContent=foods.length+" saved";
 host.innerHTML=foods.length?foods.map((food,index)=>'<article class="food-favourite"><div class="food-favourite-copy"><b>'+esc(food.name)+'</b><small>'+Math.round(Number(food.calories)||0)+' kcal · '+bloomFmt(food.protein)+'g protein per 100g</small></div><div class="food-favourite-actions"><button type="button" class="secondary" data-use-food-favourite="'+index+'">Add</button><button type="button" class="text-button" data-remove-food-favourite="'+index+'" aria-label="Remove '+esc(food.name)+' from favourites">Remove</button></div></article>').join(""):'<p class="empty-meal">No favourites saved yet. Search for a food, choose your portion, then save it here.</p>';
}
async function bloomSaveFoodFavourite(food){
 if(!food?.name)return;
 const foods=bloomFoodFavourites(),key=String(food.name).trim().toLowerCase();
 if(foods.some(x=>String(x.name).trim().toLowerCase()===key)){toast("That food is already in your favourites");return;}
 const clean={name:String(food.name),brand:String(food.brand||""),calories:Number(food.calories)||0,protein:Number(food.protein)||0,carbs:Number(food.carbs)||0,fats:Number(food.fats)||0,fibre:Number(food.fibre)||0,unit:food.unit==="ml"?"ml":"g"};
 if(await bloomSaveMeta("bloom_food_favourites",[clean,...foods].slice(0,60))){toast("Saved to your food favourites");bloomRenderFoodFavourites();}
}
function bloomUpdatePortion(){if(!bloomSelectedFood)return;const unit=$("portion-unit").value,amount=Math.max(.1,Number($("portion-grams").value)||100),v=bloomPortion(bloomSelectedFood,amount);$("portion-basis-note").textContent="Nutrition values are per 100"+(bloomSelectedFood.unit||"g")+(unit!==(bloomSelectedFood.unit||"g")?". Using a 1:1 ml-to-g estimate.":"");$("portion-nutrition").innerHTML=[["kcal",Math.round(v.calories)],["protein",bloomFmt(v.protein)+"g"],["carbs",bloomFmt(v.carbs)+"g"],["fat",bloomFmt(v.fats)+"g"],].map(x=>'<div><b>'+x[1]+'</b><small>'+x[0]+'</small></div>').join("");}
let bloomFoodDatabasePromise=null;
async function bloomLoadFoodDatabase(){
 if(!bloomFoodDatabasePromise)bloomFoodDatabasePromise=fetch("food-database.json").then(r=>{if(!r.ok)throw new Error("Food database could not be loaded");return r.json();}).then(d=>d.foods||[]);
 return bloomFoodDatabasePromise;
}
function bloomLocalFoodSearch(query,foods){
 const normal=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
 const synonyms={mince:["ground","minced"],minced:["ground","mince"],courgette:["zucchini"],aubergine:["eggplant"],coriander:["cilantro"],prawn:["shrimp"],prawns:["shrimp"],capsicum:["pepper"],swede:["rutabaga"],porridge:["oatmeal"],oatmeal:["porridge"],sweets:["candy"],crisps:["chips"],chips:["crisps"],jacket:["baked"],jacketpotato:["baked potato"],yoghurt:["yogurt"],yogurt:["yoghurt"],fries:["chips"],idli:["steamed rice cake","rice cake"],dosa:["dosai"],sambar:["sambhar"],sambhar:["sambar"],poha:["flattened rice"],upma:["rava upma"],uttapam:["uthappam"],rasam:["south indian soup"],paratha:["parantha"],paneer:["indian cottage cheese"],roti:["chapati"],chapati:["roti"],dal:["dhal","lentils"],dhal:["dal"],chana:["chickpeas"],chole:["chickpea curry"],rajma:["kidney bean curry"],biryani:["rice dish"],kheer:["rice pudding"],pakora:["pakoda"],eggplant:["aubergine"],cilantro:["coriander"],shrimp:["prawn","prawns"],chickpea:["chana"],chickpeas:["chana"],lentil:["dal","dhal"],lentils:["dal","dhal"],ricecake:["rice cake"]};
 const normalizedQuery=normal(query),tokens=normalizedQuery.split(" ").filter(Boolean);
 if(!tokens.length)return [];
 const distance=(a,b)=>{if(Math.abs(a.length-b.length)>1)return 2;let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++)row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=row;}return prev[b.length];};
 const sourceRank={uk_cofid:4,curated_indian:3,usda_foundation:2,usda_fndds:1};
 return foods.map(f=>{
  const name=normal(f.name),parts=name.split(" ");
  let score=0,matched=0;
  for(const token of tokens){
   const variants=[token,...(synonyms[token]||[])];
   let best=0;
   for(const variant of variants){
    for(const part of parts){
     if(part===variant||part.replace(/s$/,"")===variant.replace(/s$/,""))best=Math.max(best,100);
     else if(part.startsWith(variant)||variant.startsWith(part)&&part.length>=4)best=Math.max(best,72);
     else if(token.length>=5&&distance(part,variant)===1)best=Math.max(best,48);
    }
   }
   if(best){matched++;score+=best;}
  }
  if(matched!==tokens.length)return null;
  const phrase=name.includes(normalizedQuery),starts=name.startsWith(normalizedQuery);
  score+=(starts?180:0)+(phrase?90:0)+(sourceRank[f.source]||0)*28-Math.max(0,parts.length-tokens.length)*1.4;
  const sourceLabel=f.source==="uk_cofid"?"UK food data":f.source==="usda_foundation"?"Basic ingredient":f.source==="curated_indian"?"Indian food estimate":"Additional food entry";
  return {food:{name:f.name,brand:sourceLabel,calories:Number(f.energyKcal),protein:Number(f.proteinG),carbs:Number(f.carbsG),fats:Number(f.fatG),fibre:Number(f.fibreG)||0},score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.food.name.localeCompare(b.food.name)).slice(0,45).map(x=>x.food);
}
async function bloomSearch(query){
 const clean=String(query||"").trim().replace(/\s+/g," ");if(!clean)return;
 const status=$("food-search-status"),results=$("food-search-results"),button=$("food-search-form").querySelector("button");
 status.textContent="Searching branded UK products and food data…";results.innerHTML='<div class="food-search-loading"><span class="loading-dot"></span><span>Searching product names and supermarket brands…</span></div>';
 if(button){button.disabled=true;button.textContent="Searching…";}
 const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
 const words=norm(clean).split(" ").filter(Boolean);
 const brandAliases={
  aldi:["aldi","aldi stores","aldi stores ltd","aldi sud"],tesco:["tesco","tesco stores","tesco stores ltd"],
  lidl:["lidl","lidl great britain"],asda:["asda","asda stores","asda stores ltd"],
  sainsburys:["sainsburys","sainsbury","sainsburys supermarkets"],morrisons:["morrisons","wm morrison"],
  waitrose:["waitrose","waitrose limited"],co_op:["co op","coop","the co operative"],iceland:["iceland","iceland foods"],
  marks_spencer:["marks spencer","m s","m and s","marks and spencer"]
 };
 const requestedBrand=Object.keys(brandAliases).find(k=>brandAliases[k].some(a=>words.join(" ").includes(norm(a))||words.includes(norm(a))))||null;
 const brandWords=requestedBrand?brandAliases[requestedBrand].flatMap(x=>norm(x).split(" ")):[];
 const terms=words.filter(w=>!brandWords.includes(w)&&!["brand","branded","product","food"].includes(w));
 const searchTerms=terms.join(" ")||clean;
 const synonyms={mince:["minced","ground"],minced:["mince","ground"],ground:["mince","minced"],yoghurt:["yogurt"],yogurt:["yoghurt"],courgette:["zucchini"],zucchini:["courgette"],aubergine:["eggplant"],eggplant:["aubergine"],prawns:["prawn","shrimp"],prawn:["prawns","shrimp"],cilantro:["coriander"],coriander:["cilantro"],porridge:["oatmeal","oats"],oatmeal:["porridge","oats"],chips:["fries"],fries:["chips"],crisps:["chips"],sweetcorn:["corn"],capsicum:["pepper"],chickpeas:["chana","garbanzo"],chana:["chickpeas"],lentils:["dal","dhal"],dal:["lentils","dhal"],dhal:["lentils","dal"],chapati:["roti"],roti:["chapati"],idli:["idly"],idly:["idli"],dosa:["dosai"],dosai:["dosa"],paneer:["indian cheese"],sambar:["sambhar"],sambhar:["sambar"],quark:["soft cheese"],scallions:["spring onion"],"spring onion":["scallions"],"sweet potato":["yam"]};
 const scoreText=(text)=>{
  const parts=norm(text).split(" ").filter(Boolean);let score=0,matched=0;
  for(const t of terms){const variants=[t,...(synonyms[t]||[])];let best=0;
   for(const v of variants){if(parts.includes(v))best=Math.max(best,120);else if(v.length>=4&&parts.some(p=>p.length>=4&&(p.startsWith(v)||v.startsWith(p))))best=Math.max(best,65);}
   if(best){matched++;score+=best;}
  }
  return {score,matched};
 };
 let local=[],products=[],apiMessage="";
 try{
  const foods=await bloomLoadFoodDatabase();
  local=foods.map(f=>{const r=scoreText([f.name,f.category].join(" "));if(!terms.length||r.matched!==terms.length)return null;const exact=norm(f.name)===norm(searchTerms),phrase=norm(f.name).includes(norm(searchTerms));return {food:{name:f.name,brand:f.source==="uk_cofid"?"UK CoFID":"Food database",calories:Number(f.energyKcal)||0,protein:Number(f.proteinG)||0,carbs:Number(f.carbsG)||0,fats:Number(f.fatG)||0,fibre:Number(f.fibreG)||0},score:r.score+(exact?220:0)+(phrase?100:0)+(f.source==="uk_cofid"?65:0),kind:"generic"};}).filter(Boolean);
 }catch(err){console.warn("BLOOM local food data:",err);}
 try{
  // Open Food Facts v2 search is FILTER-ONLY and ignores search_terms.
  // Use its legacy full-text endpoint for actual keyword and brand searches.
  const fields="product_name,generic_name,brands,brands_tags,stores,stores_tags,nutriments,code,countries_tags,quantity,serving_size,completeness,unique_scans_n";
  const aldiOwnBrands=["ashfields","brooklea","specially selected","the pantry","everyday essentials","cowbelle","nordpak","plant menu","the fishmonger","the butcher's selection","specially selected","sundae shoppe","kilkeely","crestwood","specially selected"];
  const queryList=[...new Set([clean,searchTerms,...(requestedBrand==="aldi"?aldiOwnBrands.slice(0,9).map(b=>searchTerms+" "+b):[])].filter(Boolean))];
  const responses=await Promise.all(queryList.map(async q=>{const params=new URLSearchParams({search_terms:q,search_simple:"1",action:"process",json:"1",page_size:"100",fields});const response=await fetch("https://world.openfoodfacts.org/cgi/search.pl?"+params.toString(),{headers:{"Accept":"application/json"}});if(!response.ok)throw new Error("Branded product search is temporarily unavailable");const data=await response.json();return data.products||[];}));
  const allProducts=responses.flat(),seen=new Set();
  products=allProducts.map(p=>{
   const name=String(p.product_name||"").trim(),brand=String(p.brands||"").trim(),n=p.nutriments||{};
   if(!name)return null;
   const kcal=n["energy-kcal_100g"]??(Number.isFinite(Number(n["energy-kj_100g"]))?Number(n["energy-kj_100g"])/4.184:null);
   const hasMl=["energy-kcal_100ml","proteins_100ml","carbohydrates_100ml","fat_100ml"].every(k=>n[k]!==undefined&&n[k]!==null&&n[k]!=="");const vals=hasMl?[n["energy-kcal_100ml"]??(Number(n["energy-kj_100ml"]||0)/4.184),n.proteins_100ml,n.carbohydrates_100ml,n.fat_100ml]:[kcal,n.proteins_100g,n.carbohydrates_100g,n.fat_100g];
   if(vals.some(v=>v===null||v===undefined||v===""||!Number.isFinite(Number(v))))return null;
   const productText=[name,p.generic_name,p.quantity].join(" "),brandText=norm(brand);
   const r=scoreText(productText);
   if(terms.length&&r.matched!==terms.length)return null;
   const aliases=requestedBrand?brandAliases[requestedBrand]:[],storeText=norm([p.stores,...(p.stores_tags||[])].join(" "));
   const aldiLabelMatch=requestedBrand==="aldi"&&aldiOwnBrands.some(a=>brandText.includes(norm(a))||storeText.includes(norm(a))||(Array.isArray(p.brands_tags)&&p.brands_tags.some(t=>norm(t).includes(norm(a)))));
   const brandMatch=!requestedBrand||aliases.some(a=>brandText.includes(norm(a))||storeText.includes(norm(a)))||(Array.isArray(p.brands_tags)&&p.brands_tags.some(t=>aliases.some(a=>norm(t).includes(norm(a)))))||aldiLabelMatch;
   if(!brandMatch)return null;
   const country=norm(Array.isArray(p.countries_tags)?p.countries_tags.join(" "):"");
   const key=String(p.code||norm(name+brand));if(seen.has(key))return null;seen.add(key);
   const completeness=Number(p.completeness)||0,scans=Number(p.unique_scans_n)||0;
   const exact=norm(name)===norm(searchTerms),phrase=norm(name).includes(norm(searchTerms));
   return {food:{name,brand:[brand,p.stores].filter(Boolean).join(" · ")||"Branded product",...bloomProductNutrients(p)},score:r.score+(exact?260:0)+(phrase?120:0)+Math.min(completeness,1)*20+Math.min(scans,100)*.08+(/united kingdom|en united kingdom|uk/.test(country)?35:0),kind:"branded"};
  }).filter(Boolean);
 }catch(err){apiMessage=" Supermarket product data is temporarily unavailable.";console.warn("BLOOM branded food search:",err);}
 let combined=[...products,...local].sort((a,b)=>b.score-a.score);
 const dedupe=new Set();combined=combined.filter(x=>{const k=norm(x.food.name+" "+x.food.brand);if(dedupe.has(k))return false;dedupe.add(k);return true;}).slice(0,50);
 window.bloomSearchResults=combined.map(x=>x.food);
 if(!combined.length){
  status.textContent=(requestedBrand?"No matching "+requestedBrand.replace("_"," ")+" product with complete nutrition values was found. Try the product name without the brand or scan its barcode.":"No close match with reliable nutrition values was found. Try fewer words or scan the barcode.")+apiMessage;
  results.innerHTML="<div class=\"food-empty\"><b>No reliable match found</b><span>We won't guess nutrition values. Try another search or enter the values from the packaging.</span></div>";
 }else{
  const branded=combined.filter(x=>x.kind==="branded").length;
  status.textContent=combined.length+" results · "+branded+" supermarket/branded products · "+(combined.length-branded)+" generic foods. Values shown per 100g; check the pack for exact product values.";
  results.innerHTML=combined.map((x,i)=>{const f=x.food;return '<button type="button" class="food-result" data-food-index="'+i+'"><span class="food-result-main"><b>'+esc(f.name)+'</b><small>'+esc(f.brand)+'</small><em>Protein '+bloomFmt(f.protein)+'g · Carbs '+bloomFmt(f.carbs)+'g · Fat '+bloomFmt(f.fats)+'g</em></span><strong>'+Math.round(f.calories)+'<small>kcal / 100'+(f.unit||"g")+'</small><span class="food-result-arrow">›</span></strong></button>';}).join("");
 }
 if(button){button.disabled=false;button.textContent="Search foods";}
}
async function bloomLookupBarcode(code){
 $("food-search-status").textContent="Looking up barcode…";
 try{
  const fields="product_name,product_name_en,generic_name,brands,quantity,nutriments,code,countries_tags";
  const response=await fetch("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)+".json?fields="+fields,{headers:{"Accept":"application/json"}});
  if(!response.ok)throw new Error("The product database could not be reached. Try again or search by name.");
  const data=await response.json(),p=data.product,n=p?.nutriments||{},name=p?.product_name||p?.product_name_en||p?.generic_name;
  const has100g=["proteins_100g","carbohydrates_100g","fat_100g"].every(k=>n[k]!==undefined&&n[k]!==null&&n[k]!=="")&&(n["energy-kcal_100g"]!==undefined||n["energy-kj_100g"]!==undefined);
  const has100ml=["proteins_100ml","carbohydrates_100ml","fat_100ml"].every(k=>n[k]!==undefined&&n[k]!==null&&n[k]!=="")&&(n["energy-kcal_100ml"]!==undefined||n["energy-kj_100ml"]!==undefined);
  if(data.status!==1||!p||!name||(!has100g&&!has100ml))throw new Error("Barcode recognised, but this product has no complete nutrition information in the database yet. Try searching its name or add the values from the packet.");
  const nutrients=bloomProductNutrients(p);
  bloomSelectedFood={name:name+(p.brands?" · "+p.brands:""),...nutrients};
  $("selected-food-name").textContent=bloomSelectedFood.name;$("portion-grams").value=100;$("portion-unit").value=bloomSelectedFood.unit||"g";$("portion-panel").classList.remove("hidden");bloomUpdatePortion();$("food-search-results").innerHTML="";
  $("food-search-status").textContent="Product found. Enter the amount you ate.";$("barcode-status").textContent="Product found — adjust the portion below and add it to your diary.";$("scanner-indicator").textContent="Product found";$("scanner-indicator").classList.add("is-active");$("scanner-indicator").classList.remove("is-error");
 }catch(e){$("food-search-status").textContent=e.message+" Try searching by food name instead.";$("barcode-status").textContent=e.message;$("scanner-indicator").textContent="Not found";$("scanner-indicator").classList.remove("is-active");$("scanner-indicator").classList.add("is-error");}
}
function bloomHandleScannedCode(raw){
 const value=String(raw||"").trim();
 const direct=value.match(/^\d{8,14}$/);
 const fromUrl=value.match(/(?:product\/|[?&](?:barcode|code|id)=)(\d{8,14})/i);
 const anyDigits=value.match(/\b(\d{8,14})\b/);
 const code=direct?.[0]||fromUrl?.[1]||anyDigits?.[1];
 if(code){$("barcode-input").value=code;bloomLookupBarcode(code);return;}
 $("barcode-status").textContent="The camera read a code, but it wasn't a standard food barcode. Try searching for the product by name.";
 $("food-search-status").textContent="This code doesn't contain a recognised food barcode. Search the product name instead.";
}
let bloomScannerStream=null,bloomScannerTimer=null;
let bloomZxingReader=null,bloomZxingControls=null;
function bloomScannerState(label,detail,active=false){
 const badge=$("scanner-indicator"),live=$("scanner-live"),status=$("barcode-status");
 if(badge){badge.textContent=label;badge.classList.toggle("is-active",active);badge.classList.toggle("is-error",!active&&/unavailable|blocked|error|denied/i.test(label));}
 if(live)live.textContent=detail;
 if(status)status.textContent=detail;
}
async function bloomStartScanner(){
 const video=$("barcode-video");
 $("barcode-camera").classList.remove("hidden");$("barcode-start").disabled=true;
 bloomScannerState("Starting","Requesting camera access…",true);
 try{
  if(!window.isSecureContext)throw new Error("Camera scanning needs a secure HTTPS connection. Open BLOOM using its GitHub Pages address.");
  if(!navigator.mediaDevices?.getUserMedia)throw new Error("This browser cannot access a camera. Check that you're using the secure BLOOM website.");
  const formats=window.ZXing?.BarcodeFormat?[ZXing.BarcodeFormat.EAN_13,ZXing.BarcodeFormat.EAN_8,ZXing.BarcodeFormat.UPC_A,ZXing.BarcodeFormat.UPC_E,ZXing.BarcodeFormat.CODE_128]:[];
  if(window.ZXing?.BrowserMultiFormatReader&&formats.length){
   const hints=new Map();hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,formats);hints.set(ZXing.DecodeHintType.TRY_HARDER,true);
   bloomZxingReader=new ZXing.BrowserMultiFormatReader(hints,250);
   bloomZxingControls=await bloomZxingReader.decodeFromVideoDevice(undefined,video,(result,error)=>{
    if(result){const code=result.getText();bloomStopScanner();bloomScannerState("Code found","Barcode lines decoded. Looking up the product…",true);bloomHandleScannedCode(code);}
   });
   bloomScannerState("Scanning","Point your camera at the barcode's black lines — no typing or printed numbers needed. Hold steady and let BLOOM focus.",true);return;
  }
  if("BarcodeDetector" in window){
   const supported=await BarcodeDetector.getSupportedFormats(),nativeFormats=["ean_13","ean_8","upc_a","upc_e"].filter(x=>supported.includes(x));
   if(nativeFormats.length){
    const detector=new BarcodeDetector({formats:nativeFormats});
    bloomScannerStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false});
    video.srcObject=bloomScannerStream;await video.play();
    bloomScannerState("Scanning","Point your camera at the barcode's black lines — no typing or printed numbers needed.",true);
    const scan=async()=>{if(!bloomScannerStream)return;try{const codes=await detector.detect(video);if(codes.length){const code=codes[0].rawValue;bloomStopScanner();bloomScannerState("Code found","Barcode lines decoded. Looking up the product…",true);bloomHandleScannedCode(code);return;}}catch(e){}bloomScannerTimer=setTimeout(scan,180);};scan();return;
   }
  }
  throw new Error("This browser doesn't support live barcode scanning. Try opening BLOOM in Safari or Chrome and allow camera access.");
 }catch(e){
  bloomStopScanner();
  const msg=e.name==="NotAllowedError"?"Camera permission was blocked. Allow camera access for BLOOM in your browser settings, then try again.":e.name==="NotFoundError"?"No camera was found on this device.":(e.message||"Camera could not start.");
  bloomScannerState("Unavailable",msg,false);
 }finally{$("barcode-start").disabled=false;}
}
function bloomStopScanner(){
 if(bloomScannerTimer)clearTimeout(bloomScannerTimer);
 if(bloomScannerStream)bloomScannerStream.getTracks().forEach(t=>t.stop());bloomScannerStream=null;
 if(bloomZxingControls){bloomZxingControls.stop();bloomZxingControls=null;}
 if(bloomZxingReader){bloomZxingReader.reset();bloomZxingReader=null;}
 const v=$("barcode-video");if(v)v.srcObject=null;
 const camera=$("barcode-camera");if(camera)camera.classList.add("hidden");
 const start=$("barcode-start");if(start)start.disabled=false;
 bloomScannerState("Ready","Scanner closed. Reopen it to scan another barcode, or enter the digits manually.",false);
}

async function bloomUpdateMealPortion(id){
 const input=document.querySelector('[data-edit-grams="'+id+'"]'),saved={...(user.user_metadata?.bloom_meal_nutrition||{})},p=saved[id],grams=Math.max(1,Number(input?.value)||1);if(!p)return toast("This food does not have saved portion data.");
 const v=bloomPortion(p,grams),update={calories:v.calories,protein:v.protein,carbs:v.carbs,fats:v.fats,fibre:v.fibre,name:p.name+" · "+bloomFmt(grams)+"g"};
 const result=await db.from("meals").update(update).eq("id",id).eq("user_id",user.id);if(result.error)return toast(result.error.message);
 saved[id]={...p,grams};const meta=await db.auth.updateUser({data:{bloom_meal_nutrition:saved}});if(meta.error)return toast(meta.error.message);user=meta.data.user;toast("Portion and macros updated");show("nutrition");
}

function bind(page){
 if(page==="progress"){
  const form=$("progress-photo-form");form.elements.namedItem("photo_date").value=today();
  $("progress-photo-file").addEventListener("change",e=>{$("progress-photo-file-name").textContent=e.target.files?.[0]?.name||"No photo selected yet";});
  form.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,file=f.elements.namedItem("photo").files[0];if(!file)return toast("Choose a photo first.");if(!file.type.startsWith("image/"))return toast("Please choose an image.");if(file.size>12*1024*1024)return toast("Please choose a photo smaller than 12MB.");try{await bloomSavePhoto({id:crypto.randomUUID(),date:f.elements.namedItem("photo_date").value||today(),note:f.elements.namedItem("note").value.trim(),image:file});toast("Progress photo saved on this device");f.reset();f.elements.namedItem("photo_date").value=today();bloomLoadPhotos();}catch(err){toast("Couldn't save this photo in your browser.");}});
  $("progress-photo-gallery").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-photo]");if(!b)return;await bloomDeletePhoto(b.dataset.deletePhoto);toast("Photo deleted");bloomLoadPhotos();});
  return;
 }
 if(page!=="nutrition"){const forms={habits:["habit-form",async f=>db.from("habits").insert({user_id:user.id,name:f.elements.namedItem("name").value.trim(),icon:f.elements.namedItem("icon").value.trim()})],workouts:["workout-form",async f=>db.from("workouts").insert({user_id:user.id,workout_date:today(),workout_type:f.elements.namedItem("type").value,duration_minutes:Number(f.elements.namedItem("duration").value)||0,notes:f.elements.namedItem("notes").value})],journal:["journal-form",async f=>db.from("journal_entries").insert({user_id:user.id,entry_date:today(),title:f.elements.namedItem("title").value,content:f.elements.namedItem("content").value})]};if(!forms[page])return;const [id,save]=forms[page];$(id).addEventListener("submit",async e=>{e.preventDefault();const r=await save(e.currentTarget);if(r.error)return toast(r.error.message);toast("Saved to your BLOOM space");show(page)});return;}
 $("food-search-form").addEventListener("submit",e=>{e.preventDefault();bloomSearch(e.currentTarget.elements.namedItem("query").value.trim());});
 $("food-search-results").addEventListener("click",e=>{const b=e.target.closest("[data-food-index]");if(!b)return;bloomSelectedFood=window.bloomSearchResults?.[Number(b.dataset.foodIndex)];if(!bloomSelectedFood)return;$("selected-food-name").textContent=bloomSelectedFood.name;$("portion-grams").value=100;$("portion-unit").value=bloomSelectedFood.unit||"g";$("portion-panel").classList.remove("hidden");bloomUpdatePortion();$("portion-panel").scrollIntoView({behavior:"smooth",block:"start"});});
 $("save-selected-food").addEventListener("click",()=>bloomSaveFoodFavourite(bloomSelectedFood));
 $("food-favourites-list").addEventListener("click",async e=>{
  const use=e.target.closest("[data-use-food-favourite]");
  if(use){const food=bloomFoodFavourites()[Number(use.dataset.useFoodFavourite)];if(!food)return;bloomSelectedFood=food;$("selected-food-name").textContent=food.name;$("portion-grams").value=100;$("portion-unit").value=food.unit||"g";$("portion-panel").classList.remove("hidden");bloomUpdatePortion();$("portion-panel").scrollIntoView({behavior:"smooth",block:"center"});return;}
  const remove=e.target.closest("[data-remove-food-favourite]");
  if(remove){const foods=bloomFoodFavourites().filter((_,i)=>i!==Number(remove.dataset.removeFoodFavourite));if(await bloomSaveMeta("bloom_food_favourites",foods)){toast("Favourite removed");bloomRenderFoodFavourites();}}
 });
 $("portion-grams").addEventListener("input",bloomUpdatePortion);$("portion-unit").addEventListener("change",bloomUpdatePortion);
 $("barcode-start").addEventListener("click",bloomStartScanner);$("barcode-stop").addEventListener("click",bloomStopScanner);$("barcode-lookup").addEventListener("click",()=>{const code=$("barcode-input").value.trim();if(!/^\\d{8,14}$/.test(code)){$("barcode-status").textContent="Enter a barcode containing 8–14 digits.";return;}bloomLookupBarcode(code);});$("barcode-input").addEventListener("keydown",e=>{if(e.key==="Enter"){$("barcode-lookup").click();}});
 $("meal-list").addEventListener("click",async e=>{
  const edit=e.target.closest("[data-edit-food]");
  if(edit){
   const r=await db.from("meals").select("id,name,calories,protein,carbs,fats").eq("id",edit.dataset.editFood).eq("user_id",user.id).single();
   if(r.error)return toast(r.error.message);
   const f=$("food-macro-edit-form");f.elements.namedItem("id").value=r.data.id;f.elements.namedItem("name").value=r.data.name;
   ["calories","protein","carbs","fats"].forEach(k=>f.elements.namedItem(k).value=Number(r.data[k]||0));
   $("food-macro-edit-panel").classList.remove("hidden");$("food-macro-edit-panel").scrollIntoView({behavior:"smooth",block:"center"});return;
  }
  const b=e.target.closest("[data-update-portion]");if(b){bloomUpdateMealPortion(b.dataset.updatePortion);return;}
  const del=e.target.closest("[data-delete-food]");
  if(del){
   const id=del.dataset.deleteFood;
   if(!confirm("Delete this food from today's diary?"))return;
   const result=await db.from("meals").delete().eq("id",id).eq("user_id",user.id);
   if(result.error)return toast(result.error.message);
   const saved={...(user.user_metadata?.bloom_meal_nutrition||{})};delete saved[id];
   const meta=await db.auth.updateUser({data:{bloom_meal_nutrition:saved}});
   if(meta.error)return toast(meta.error.message);
   user=meta.data.user;toast("Food removed from your diary");show("nutrition");
  }
 });
 const editor=document.createElement("article");editor.className="card food-macro-edit-panel hidden";editor.id="food-macro-edit-panel";
 editor.innerHTML='<p class="eyebrow">CHECK AGAINST THE PACKAGING</p><h2>Edit this food</h2><p>Enter the nutrition for the portion you actually ate. Values will replace the current diary entry.</p><form id="food-macro-edit-form" class="form"><input type="hidden" name="id"><label>Food name<input name="name" required></label><label>Calories (kcal)<input name="calories" type="number" min="0" step=".1" required></label><label>Protein (g)<input name="protein" type="number" min="0" step=".1"></label><label>Carbohydrates (g)<input name="carbs" type="number" min="0" step=".1"></label><label>Fat (g)<input name="fats" type="number" min="0" step=".1"></label><div class="actions"><button class="primary">Save corrected values</button><button type="button" class="secondary" id="cancel-food-edit">Cancel</button></div></form>';
 $("content").append(editor);
 $("cancel-food-edit").addEventListener("click",()=>$("food-macro-edit-panel").classList.add("hidden"));
 $("food-macro-edit-form").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget,id=f.elements.namedItem("id").value;
  const values={name:f.elements.namedItem("name").value.trim(),calories:Number(f.elements.namedItem("calories").value)||0,protein:Number(f.elements.namedItem("protein").value)||0,carbs:Number(f.elements.namedItem("carbs").value)||0,fats:Number(f.elements.namedItem("fats").value)||0};
  const nutritionCheck=bloomValidateFoodMacros(values.calories,values.protein,values.carbs,values.fats);if(!nutritionCheck.valid)return toast("These values do not balance: the macros equal about "+Math.round(nutritionCheck.macroKcal)+" kcal. Please check the food packaging.");
  const r=await db.from("meals").update(values).eq("id",id).eq("user_id",user.id);if(r.error)return toast(r.error.message);
  const saved={...(user.user_metadata?.bloom_meal_nutrition||{})},portion=saved[id];
  if(portion){const grams=Math.max(1,Number(portion.grams)||100);saved[id]={...portion,name:values.name,calories:values.calories*100/grams,protein:values.protein*100/grams,carbs:values.carbs*100/grams,fats:values.fats*100/grams};const meta=await db.auth.updateUser({data:{bloom_meal_nutrition:saved}});if(meta.error)return toast(meta.error.message);user=meta.data.user;}
  toast("Food values corrected");show("nutrition");
 });
 $("change-food").addEventListener("click",()=>{$("portion-panel").classList.add("hidden");bloomSelectedFood=null;});
 $("add-selected-food").addEventListener("click",async()=>{if(!bloomSelectedFood)return;const amount=Math.max(.1,Number($("portion-grams").value)||100),unit=$("portion-unit").value||bloomSelectedFood.unit||"g",v=bloomPortion(bloomSelectedFood,amount),r=await db.from("meals").insert({user_id:user.id,meal_date:today(),name:bloomSelectedFood.name+" · "+bloomFmt(amount)+unit,meal_type:$("portion-meal-type").value,calories:v.calories,protein:v.protein,carbs:v.carbs,fats:v.fats,fibre:v.fibre}).select("id").single();if(r.error)return toast(r.error.message);const saved={...(user.user_metadata?.bloom_meal_nutrition||{})};saved[r.data.id]={name:bloomSelectedFood.name,grams:amount,unit,...bloomSelectedFood};const meta=await db.auth.updateUser({data:{bloom_meal_nutrition:saved}});if(meta.error)return toast(meta.error.message);user=meta.data.user;toast("Portion added to diary");bloomSelectedFood=null;show("nutrition");});
 const goalForm=$("nutrition-goals-form");
 goalForm.elements.namedItem("calories").addEventListener("input",()=>bloomUpdateGoalMacros());
 ["protein","carbs","fats"].forEach(k=>goalForm.elements.namedItem(k).addEventListener("input",()=>bloomUpdateGoalMacros(k)));
 goalForm.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,g={calories:Number(f.elements.namedItem("calories").value)||0};["protein","carbs","fats"].forEach(k=>g[k]=Number(f.elements.namedItem(k).value)||0);if(g.calories<500||g.calories>10000)return toast("Please enter a daily calorie target between 500 and 10,000 kcal.");const check=bloomValidateFoodMacros(g.calories,g.protein,g.carbs,g.fats);if(!check.valid)return toast("Your macros add up to "+Math.round(check.macroKcal)+" kcal, not "+g.calories+". Adjust them so they match your calorie target.");const r=await db.auth.updateUser({data:{nutrition_goals:g}});if(r.error)return toast(r.error.message);user=r.data.user;toast("Daily calorie and macro targets saved");await Promise.all([loadMeals(),loadDashboard()]);});
 $("manual-meal-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,values={calories:Number(f.elements.namedItem("calories").value)||0,protein:Number(f.elements.namedItem("protein").value)||0,carbs:Number(f.elements.namedItem("carbs").value)||0,fats:Number(f.elements.namedItem("fats").value)||0};if(values.calories<=0)return toast("Enter the calories for the portion you ate.");if(Object.values(values).some(v=>!Number.isFinite(v)||v<0))return toast("Nutrition values must be valid positive numbers.");const check=bloomValidateFoodMacros(values.calories,values.protein,values.carbs,values.fats);if(!check.valid)return toast("These numbers don't look consistent: the macros equal about "+Math.round(check.macroKcal)+" kcal, but you entered "+Math.round(values.calories)+" kcal. Please check the label.");const r=await db.from("meals").insert({user_id:user.id,meal_date:today(),name:f.elements.namedItem("name").value.trim(),meal_type:f.elements.namedItem("type").value,...values,fibre:0});if(r.error)return toast(r.error.message);toast("Food added — nutrition check passed");show("nutrition");});
 $("water-add-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,ml=Number(f.elements.namedItem("water_ml").value)||0;if(ml<=0)return;const all={...(user.user_metadata?.bloom_water||{})},d=today();all[d]=Number(all[d]||0)+ml;const r=await db.auth.updateUser({data:{bloom_water:all}});if(r.error)return toast(r.error.message);user=r.data.user;toast("Water added");loadMeals();f.reset();});
}

// BLOOM everyday tools: calendar, measurements, workout plans, meal plans and reports.
// Personal planning data is stored in the signed-in user's Supabase metadata.
const bloomOriginalBind = bind;
const bloomOriginalLoadMeals = loadMeals;
let bloomCalendarMonth = new Date(new Date().getFullYear(),new Date().getMonth(),1);
function bloomMeta(key,fallback){return user?.user_metadata?.[key]??fallback;}
async function bloomSaveMeta(key,value){
 const payload={...(user.user_metadata||{}),[key]:value};
 const result=await db.auth.updateUser({data:payload});
 if(result.error){toast(result.error.message);return false;}
 user=result.data.user;return true;
}
function bloomDateLabel(value,opts={weekday:"short",day:"numeric",month:"short"}){return new Date(value+"T12:00:00").toLocaleDateString("en-GB",opts);}
function bloomMonthKey(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");}
function bloomNewId(){return (crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2));}

templates.calendar = '<div class="grid"><article class="card wide welcome"><p class="eyebrow">YOUR MONTH</p><h2>Every little win counts.</h2><p>See the days you moved, nourished yourself and checked in with your habits.</p></article><article class="card wide"><div class="calendar-head"><button type="button" class="secondary" id="calendar-prev">‹</button><h2 id="calendar-month-title"></h2><button type="button" class="secondary" id="calendar-next">›</button></div><div class="calendar-grid" id="calendar-grid"></div><div class="calendar-legend"><span><i class="cal-dot workout"></i> Workout</span><span><i class="cal-dot food"></i> Food logged</span><span><i class="cal-dot habit"></i> Habits</span></div></article><article class="card wide"><p class="eyebrow">SELECTED DAY</p><h2 id="calendar-selected-title">Choose a day</h2><div id="calendar-day-detail">Tap a date to see your activity.</div></article></div>';
templates.measurements = '<div class="grid"><article class="card wide welcome"><p class="eyebrow">BODY PROGRESS</p><h2>Track more than the scales.</h2><p>Record measurements over time and notice changes in strength, shape and how you feel.</p></article><article class="card"><h2>New check-in</h2><form id="measurement-form" class="form"><label>Date<input type="date" name="date" required></label><label>Weight (kg)<input type="number" name="weight" min="0" step=".1" placeholder="Optional"></label><label>Waist (cm)<input type="number" name="waist" min="0" step=".1" placeholder="Optional"></label><label>Hips (cm)<input type="number" name="hips" min="0" step=".1" placeholder="Optional"></label><label>Thigh (cm)<input type="number" name="thigh" min="0" step=".1" placeholder="Optional"></label><label>Arm (cm)<input type="number" name="arm" min="0" step=".1" placeholder="Optional"></label><label>Notes<textarea name="notes" rows="2" placeholder="Energy, strength, how you feel…"></textarea></label><button class="primary">Save check-in</button></form></article><article class="card"><p class="eyebrow">YOUR HISTORY</p><h2>Measurements over time</h2><div id="measurement-history">Loading…</div></article></div>';
templates.mealplan = '<div class="meal-planner-page"><article class="card wide welcome"><p class="eyebrow">YOUR WEEKLY FOOD HUB</p><h2>Keep meals simple.</h2><p>Choose what you’re eating, add it to your week, and build your shopping list as you go.</p></article><div class="meal-planner-layout"><article class="card meal-planner-builder"><p class="eyebrow">QUICK ADD</p><h2>Plan a meal</h2><p class="meal-plan-helper">Just three things to get started.</p><form id="mealplan-form" class="form meal-plan-simple-form"><label>Day<input type="date" name="date" required></label><label>Meal<select name="type"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option></select></label><label>What are you having?<input name="name" required placeholder="e.g. Chicken fajita bowls"></label><details class="meal-plan-more"><summary>Add ingredients or notes <span>Optional</span></summary><div class="meal-plan-extra-fields"><label>Servings<input name="servings" type="number" min="1" max="20" value="2"></label><label>Ingredients<textarea name="ingredients" rows="3" placeholder="Add ingredients, one per line"></textarea></label><label>Notes<textarea name="notes" rows="2" placeholder="Prep ideas or cooking notes"></textarea></label></div></details><button class="primary">Add to my week</button></form></article><article class="card meal-planner-week"><div class="card-heading"><div><p class="eyebrow">YOUR PLAN</p><h2>This week</h2></div><span class="pill" id="mealplan-count">0 meals</span></div><div class="meal-week-controls"><button type="button" class="secondary" id="mealweek-prev">‹ Previous</button><button type="button" class="secondary" id="mealweek-next">Next ›</button></div><p id="mealweek-label" class="nutrition-hint"></p><div id="mealplan-list">Loading…</div></article></div><article class="card wide meal-shopping-card"><div class="card-heading"><div><p class="eyebrow">SHOPPING LIST</p><h2>What you need</h2><p>Add items yourself or bring ingredients across from this week’s meals.</p></div><span class="pill" id="shopping-count">0 items left</span></div><form id="shopping-form" class="shopping-form"><input name="item" required placeholder="Add milk, eggs, fruit…"><button class="primary">Add item</button></form><div class="shopping-actions"><button type="button" class="secondary" id="shopping-add-week">Add this week’s ingredients</button><button type="button" class="text-button" id="shopping-clear-done">Clear completed</button></div><div id="shopping-list"></div></article></div>';
templates.reports = '<div class="reports-page"><article class="card wide reports-hero"><div><p class="eyebrow">YOUR PROGRESS, IN PERSPECTIVE</p><h2>Small steps. Real progress.</h2><p>Your training, nutrition and habits — brought together so you can see the bigger picture.</p></div><div class="reports-hero-mark" aria-hidden="true"><span>30</span><small>DAY VIEW</small></div></article><section class="reports-summary-grid" aria-label="Your progress summary"><article class="card report-stat"><span class="report-stat-icon">↗</span><p class="eyebrow">TRAINING · 7 DAYS</p><div class="metric" id="report-week-workouts">—</div><p>workouts completed</p></article><article class="card report-stat"><span class="report-stat-icon">◉</span><p class="eyebrow">FOOD · 7 DAYS</p><div class="metric" id="report-week-calories">—</div><p>average kcal per logged day</p></article><article class="card report-stat"><span class="report-stat-icon">↗</span><p class="eyebrow">TRAINING · 30 DAYS</p><div class="metric" id="report-month-workouts">—</div><p>workouts completed</p></article><article class="card report-stat"><span class="report-stat-icon">✓</span><p class="eyebrow">HABITS · 30 DAYS</p><div class="metric" id="report-month-habits">—</div><p>completed habit check-ins</p></article></section><article class="card wide reports-activity-card"><div class="card-heading"><div><p class="eyebrow">YOUR LAST 30 DAYS</p><h2>Daily activity</h2><p>A simple day-by-day look at the movement and food you have logged.</p></div><span class="report-period-label">30 DAYS</span></div><div id="report-daily-list" class="report-timeline">Loading your activity…</div></article><div id="weekly-review-slot"></div></div>';

async function bloomLoadCalendar(){
 const first=new Date(bloomCalendarMonth.getFullYear(),bloomCalendarMonth.getMonth(),1),last=new Date(bloomCalendarMonth.getFullYear(),bloomCalendarMonth.getMonth()+1,0);
 $("calendar-month-title").textContent=first.toLocaleDateString("en-GB",{month:"long",year:"numeric"});
 const from=bloomMonthKey(first)+"-01",to=bloomMonthKey(first)+"-"+String(last.getDate()).padStart(2,"0");
 const [w,m,h]=await Promise.all([
  db.from("workouts").select("workout_date,workout_type").gte("workout_date",from).lte("workout_date",to),
  db.from("meals").select("meal_date,calories").gte("meal_date",from).lte("meal_date",to),
  db.from("habit_logs").select("completed_on,completed").gte("completed_on",from).lte("completed_on",to).eq("completed",true)
 ]);
 for(const r of [w,m,h])if(r.error)return toast(r.error.message);
 const events={};const add=(d,k)=>{events[d]??={workout:0,food:0,habit:0};events[d][k]++;};
 (w.data||[]).forEach(x=>add(x.workout_date,"workout"));(m.data||[]).forEach(x=>add(x.meal_date,"food"));(h.data||[]).forEach(x=>add(x.completed_on,"habit"));
 const offset=(first.getDay()+6)%7,days=[];
 for(let n=0;n<offset;n++)days.push('<span class="calendar-blank"></span>');
 for(let n=1;n<=last.getDate();n++){
  const d=bloomMonthKey(first)+"-"+String(n).padStart(2,"0"),e=events[d]||{workout:0,food:0,habit:0},active=d===today();
  days.push('<button type="button" class="calendar-day '+(active?"is-today ":"")+'" data-calendar-date="'+d+'"><b>'+n+'</b><span class="calendar-dots">'+(e.workout?'<i class="cal-dot workout"></i>':"")+(e.food?'<i class="cal-dot food"></i>':"")+(e.habit?'<i class="cal-dot habit"></i>':"")+'</span></button>');
 }
 $("calendar-grid").innerHTML=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>'<span class="calendar-weekday">'+x+'</span>').join("")+days.join("");
 const selected=$("calendar-selected-title");selected.textContent=bloomDateLabel(today(),{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 bloomShowCalendarDay(today(),events);
}
async function bloomShowCalendarDay(date,events){
 $("calendar-selected-title").textContent=bloomDateLabel(date,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 const [w,m,h]=await Promise.all([db.from("workouts").select("workout_type,duration_minutes").eq("workout_date",date),db.from("meals").select("name,calories,meal_type").eq("meal_date",date),db.from("habit_logs").select("habit_id").eq("completed_on",date).eq("completed",true)]);
 if(w.error||m.error||h.error)return toast((w.error||m.error||h.error).message);
 const parts=[];
 (w.data||[]).forEach(x=>parts.push("Workout: "+esc(x.workout_type)+" · "+(x.duration_minutes||0)+" min"));
 (m.data||[]).forEach(x=>parts.push("Food: "+esc(x.name)+" · "+Math.round(x.calories||0)+" kcal"));
 if(h.data?.length)parts.push(h.data.length+" habit(s) completed");
 $("calendar-day-detail").innerHTML=parts.length?parts.map(x=>'<div class="entry">'+x+'</div>').join(""):'<p>No activity logged on this day yet.</p>';
}
function bloomRenderMeasurements(){
 const rows=(bloomMeta("bloom_measurements",[])||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));
 $("measurement-history").innerHTML=rows.length?rows.map(x=>'<div class="entry measurement-entry"><div><b>'+bloomDateLabel(x.date,{day:"numeric",month:"short",year:"numeric"})+'</b><small>'+["weight","waist","hips","thigh","arm"].filter(k=>x[k]!==""&&x[k]!=null).map(k=>k[0].toUpperCase()+k.slice(1)+": "+x[k]+(k==="weight"?" kg":" cm")).join(" · ")+'</small>'+(x.notes?'<small>'+esc(x.notes)+'</small>':"")+'</div><button type="button" class="text-button" data-delete-measurement="'+x.id+'">Delete</button></div>').join(""):'<p>No measurements yet. Your first check-in starts your history.</p>';
}
let bloomMealWeekOffset=0;
function weekItemsForShopping(){return (bloomMeta("bloom_meal_plan",[])||[]).filter(x=>new Set(bloomWeekDates(bloomMealWeekOffset)).has(x.date)).flatMap(x=>x.ingredients||[]);}
function bloomWeekDates(offset=0){
 const base=new Date();base.setHours(12,0,0,0);const day=(base.getDay()+6)%7;base.setDate(base.getDate()-day+offset*7);
 return Array.from({length:7},(_,i)=>{const d=new Date(base);d.setDate(base.getDate()+i);return d.toISOString().slice(0,10)});
}
function bloomRenderMealPlan(){
 const items=(bloomMeta("bloom_meal_plan",[])||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
 const week=bloomWeekDates(bloomMealWeekOffset),weekSet=new Set(week),weekItems=items.filter(x=>weekSet.has(x.date));
 const label=$("mealweek-label");if(label)label.textContent=bloomDateLabel(week[0],{day:"numeric",month:"short"})+" – "+bloomDateLabel(week[6],{day:"numeric",month:"short",year:"numeric"});
 const count=$("mealplan-count");if(count)count.textContent=weekItems.length+" "+(weekItems.length===1?"meal":"meals");
 $("mealplan-list").innerHTML=week.map(date=>{const dayItems=weekItems.filter(x=>x.date===date);return '<section class="planned-day"><div class="planned-day-heading"><b>'+bloomDateLabel(date,{weekday:"long",day:"numeric",month:"short"})+'</b><span>'+dayItems.length+' planned</span></div>'+(dayItems.length?dayItems.map(x=>'<div class="planned-meal"><div class="planned-meal-main"><span class="meal-type-tag">'+esc(x.type)+'</span><b>'+esc(x.name)+'</b><small>'+(x.servings||1)+' servings</small>'+(x.ingredients?.length?'<details><summary>Ingredients ('+x.ingredients.length+')</summary><ul>'+x.ingredients.map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul></details>':"")+(x.notes?'<small>'+esc(x.notes)+'</small>':"")+'</div><div class="planned-meal-actions"><button type="button" class="text-button" data-add-plan-ingredients="'+x.id+'">Add ingredients</button><button type="button" class="text-button" data-delete-plan="'+x.id+'">Remove</button></div></div>').join(""):'<p class="empty-meal">Nothing planned</p>')+'</section>'}).join("");
 const list=bloomMeta("bloom_shopping_list",[])||[],open=list.filter(x=>!x.done).length,shopCount=$("shopping-count");if(shopCount)shopCount.textContent=open+" items left";
 $("shopping-list").innerHTML=list.length?'<div class="shopping-list-groups">'+list.map(x=>'<label class="shopping-item"><input type="checkbox" data-shop-check="'+x.id+'" '+(x.done?"checked":"")+'><span class="'+(x.done?"is-done":"")+'">'+esc(x.name)+'</span><button type="button" class="text-button" data-delete-shop="'+x.id+'">Remove</button></label>').join("")+'</div>':'<p class="empty-meal">Your shopping list is empty. Add ingredients from your planned meals or type an item above.</p>';
}
async function bloomAddIngredientsToShopping(ingredients){
 const rows=bloomMeta("bloom_shopping_list",[])||[],known=new Set(rows.map(x=>x.name.trim().toLowerCase()));
 let added=0;ingredients.forEach(name=>{const clean=String(name||"").trim();if(clean&&!known.has(clean.toLowerCase())){rows.push({id:bloomNewId(),name:clean,done:false});known.add(clean.toLowerCase());added++;}});
 if(await bloomSaveMeta("bloom_shopping_list",rows)){toast(added?added+" ingredient(s) added to shopping list":"Those ingredients are already on your list");bloomRenderMealPlan();}
}
async function bloomLoadReports(){
 const start7=new Date(Date.now()-6*86400000).toISOString().slice(0,10),start30=new Date(Date.now()-29*86400000).toISOString().slice(0,10),end=today();
 const [w7,w30,m7,m30,h30]=await Promise.all([
  db.from("workouts").select("workout_date").gte("workout_date",start7).lte("workout_date",end),
  db.from("workouts").select("workout_date,workout_type").gte("workout_date",start30).lte("workout_date",end),
  db.from("meals").select("meal_date,calories").gte("meal_date",start7).lte("meal_date",end),
  db.from("meals").select("meal_date,calories").gte("meal_date",start30).lte("meal_date",end),
  db.from("habit_logs").select("completed_on").gte("completed_on",start30).lte("completed_on",end).eq("completed",true)
 ]);
 for(const r of [w7,w30,m7,m30,h30])if(r.error)return toast(r.error.message);
 const avgDays=new Set((m7.data||[]).map(x=>x.meal_date)).size,avg=(m7.data||[]).reduce((n,x)=>n+Number(x.calories||0),0)/(avgDays||1);
 $("report-week-workouts").textContent=w7.data.length;$("report-week-calories").textContent=avgDays?Math.round(avg).toLocaleString("en-GB"):"—";
 $("report-month-workouts").textContent=w30.data.length;$("report-month-habits").textContent=h30.data.length;
 const days=Array.from({length:30},(_,i)=>{const d=new Date();d.setDate(d.getDate()-29+i);return d.toISOString().slice(0,10)});
 $("report-daily-list").innerHTML=days.slice().reverse().map(d=>{const count=(w30.data||[]).filter(x=>x.workout_date===d).length,k=(m30.data||[]).filter(x=>x.meal_date===d).reduce((n,x)=>n+Number(x.calories||0),0);return '<div class="report-day"><div class="report-day-date"><b>'+bloomDateLabel(d,{weekday:"short",day:"numeric",month:"short"})+'</b><small>'+((count||k)?'Activity logged':'Rest day')+'</small></div><div class="report-day-details">'+(count?'<span class="report-activity-tag workout-tag">↗ '+count+' '+(count===1?'workout':'workouts')+'</span>':'')+(k?'<span class="report-activity-tag food-tag">◉ '+Math.round(k).toLocaleString("en-GB")+' kcal</span>':'')+(!count&&!k?'<span class="report-no-activity">No entries</span>':'')+'</div></div>'}).join("");
}
async function bloomLoadWorkoutPlans(){
 const plans=bloomMeta("bloom_workout_plans",[])||[];
 const host=$("workout-plan-list");if(!host)return;
 host.innerHTML=plans.length?plans.map(p=>{const lines=String(p.exercises||"").split(/\n|,/).map(x=>x.trim()).filter(Boolean);return '<article class="saved-workout-plan"><div class="saved-workout-heading"><div><b>'+esc(p.name)+'</b><small>'+esc(p.type)+'</small></div><div class="plan-actions"><button type="button" class="text-button" data-start-plan="'+esc(p.id)+'">Log today</button><button type="button" class="delete-item" data-delete-workout-plan="'+esc(p.id)+'">Delete plan</button></div></div><ul class="saved-exercise-list">'+lines.map((line,i)=>'<li><span>'+esc(line)+'</span><button type="button" class="delete-item" data-delete-plan-exercise="'+esc(p.id)+'" data-exercise-index="'+i+'">Remove</button></li>').join("")+'</ul></article>'}).join(""):'<p>No saved workouts yet. Create your first reusable plan.</p>';
}
bind = async function(page){
 bloomOriginalBind(page);
 // Reattach delete actions here: the later bind() wrapper replaced the
 // original page handlers, so habit/workout delete buttons were rendered
 // without a click listener.
 if(page==="habits"){
  const removeHabit=async e=>{
   const b=e.target.closest("[data-delete-habit]");if(!b)return;
   e.preventDefault();if(b.disabled)return;
   if(!confirm("Delete this habit and its completion history?"))return;
   const id=b.dataset.deleteHabit;b.disabled=true;
   try{
    const logs=await db.from("habit_logs").delete().eq("habit_id",id).eq("user_id",user.id);
    if(logs.error)throw logs.error;
    const result=await db.from("habits").delete().eq("id",id).eq("user_id",user.id);
    if(result.error)throw result.error;
    toast("Habit deleted");await loadHabits();
   }catch(error){b.disabled=false;toast("Couldn't delete habit: "+(error.message||"Please try again."));}
  };
  $("habit-list")?.addEventListener("click",removeHabit);
  $("today-habits")?.addEventListener("click",removeHabit);
 }
 if(page==="workouts"){
  $("workout-list")?.addEventListener("click",async e=>{
   const b=e.target.closest("[data-delete-workout]");if(!b)return;
   e.preventDefault();if(b.disabled)return;
   if(!confirm("Delete this workout entry?"))return;
   b.disabled=true;
   try{
    const result=await db.from("workouts").delete().eq("id",b.dataset.deleteWorkout).eq("user_id",user.id);
    if(result.error)throw result.error;
    toast("Workout entry deleted");await loadWorkouts();
   }catch(error){b.disabled=false;toast("Couldn't delete workout: "+(error.message||"Please try again."));}
  });
 }
 if(page==="calendar"){
  $("calendar-prev").addEventListener("click",()=>{bloomCalendarMonth=new Date(bloomCalendarMonth.getFullYear(),bloomCalendarMonth.getMonth()-1,1);bloomLoadCalendar()});
  $("calendar-next").addEventListener("click",()=>{bloomCalendarMonth=new Date(bloomCalendarMonth.getFullYear(),bloomCalendarMonth.getMonth()+1,1);bloomLoadCalendar()});
  $("calendar-grid").addEventListener("click",e=>{const b=e.target.closest("[data-calendar-date]");if(b)bloomShowCalendarDay(b.dataset.calendarDate)});
  bloomLoadCalendar();
 }
 if(page==="measurements"){
  $("measurement-form").elements.namedItem("date").value=today();bloomRenderMeasurements();
  $("measurement-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,entry={id:bloomNewId(),date:f.elements.namedItem("date").value||today(),notes:f.elements.namedItem("notes").value.trim()};["weight","waist","hips","thigh","arm"].forEach(k=>entry[k]=f.elements.namedItem(k).value);if(!["weight","waist","hips","thigh","arm"].some(k=>entry[k]!==""))return toast("Add at least one measurement.");const rows=bloomMeta("bloom_measurements",[])||[];rows.push(entry);if(await bloomSaveMeta("bloom_measurements",rows)){toast("Check-in saved");show("measurements")}});
  $("measurement-history").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-measurement]");if(!b)return;const rows=(bloomMeta("bloom_measurements",[])||[]).filter(x=>x.id!==b.dataset.deleteMeasurement);if(await bloomSaveMeta("bloom_measurements",rows)){toast("Check-in deleted");bloomRenderMeasurements()}});
 }
 if(page==="mealplan"){
  $("mealplan-form").elements.namedItem("date").value=today();bloomRenderMealPlan();
  $("mealplan-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,rows=bloomMeta("bloom_meal_plan",[])||[],ingredients=f.elements.namedItem("ingredients").value.split(/\n|,/).map(x=>x.trim()).filter(Boolean);rows.push({id:bloomNewId(),date:f.elements.namedItem("date").value,type:f.elements.namedItem("type").value,name:f.elements.namedItem("name").value.trim(),servings:Number(f.elements.namedItem("servings").value)||1,ingredients,notes:f.elements.namedItem("notes").value.trim()});if(await bloomSaveMeta("bloom_meal_plan",rows)){toast("Meal added to your week");f.reset();f.elements.namedItem("date").value=today();f.elements.namedItem("servings").value=2;bloomRenderMealPlan()}});
  $("mealplan-list").addEventListener("click",async e=>{const add=e.target.closest("[data-add-plan-ingredients]"),del=e.target.closest("[data-delete-plan]");const rows=bloomMeta("bloom_meal_plan",[])||[];if(add){const p=rows.find(x=>x.id===add.dataset.addPlanIngredients);if(p)bloomAddIngredientsToShopping(p.ingredients||[]);return;}if(del){const next=rows.filter(x=>x.id!==del.dataset.deletePlan);if(await bloomSaveMeta("bloom_meal_plan",next)){toast("Meal removed");bloomRenderMealPlan()}}});
  $("mealweek-prev").addEventListener("click",()=>{bloomMealWeekOffset--;bloomRenderMealPlan()});$("mealweek-next").addEventListener("click",()=>{bloomMealWeekOffset++;bloomRenderMealPlan()});
  $("shopping-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,rows=bloomMeta("bloom_shopping_list",[])||[],name=f.elements.namedItem("item").value.trim();if(rows.some(x=>x.name.toLowerCase()===name.toLowerCase()&&!x.done)){toast("That item is already on your list");return;}rows.push({id:bloomNewId(),name,done:false});if(await bloomSaveMeta("bloom_shopping_list",rows)){f.reset();bloomRenderMealPlan()}});
  $("shopping-add-week").addEventListener("click",()=>bloomAddIngredientsToShopping(weekItemsForShopping()));
  $("shopping-clear-done").addEventListener("click",async()=>{const rows=(bloomMeta("bloom_shopping_list",[])||[]).filter(x=>!x.done);if(await bloomSaveMeta("bloom_shopping_list",rows)){toast("Completed items cleared");bloomRenderMealPlan()}});
  $("shopping-list").addEventListener("change",async e=>{const c=e.target.closest("[data-shop-check]");if(!c)return;const rows=(bloomMeta("bloom_shopping_list",[])||[]).map(x=>x.id===c.dataset.shopCheck?{...x,done:c.checked}:x);if(await bloomSaveMeta("bloom_shopping_list",rows))bloomRenderMealPlan()});
  $("shopping-list").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-shop]");if(!b)return;const rows=(bloomMeta("bloom_shopping_list",[])||[]).filter(x=>x.id!==b.dataset.deleteShop);if(await bloomSaveMeta("bloom_shopping_list",rows))bloomRenderMealPlan()});
 }
 if(page==="reports")bloomLoadReports();
 if(page==="workouts"){
  const card=document.createElement("article");card.className="card wide workout-planner-card";card.innerHTML='<p class="eyebrow">YOUR REUSABLE ROUTINES</p><h2>Workout planner</h2><p>Save sessions you repeat, then log them to your workout diary whenever you complete them.</p><form id="workout-plan-form" class="form"><label>Plan name<input name="name" required placeholder="e.g. Glutes & hamstrings"></label><label>Workout type<select name="type"><option>Upper body</option><option>Lower body</option><option>Glutes</option><option>Cardio</option><option>Full body</option><option>Abs</option><option>Active recovery</option></select></label><label>Exercises<textarea name="exercises" rows="4" required placeholder="Hip thrust — 4 × 10&#10;Romanian deadlift — 3 × 12"></textarea></label><button class="primary">Save workout plan</button></form><div id="workout-plan-list"></div>';
  $("content").querySelector(".grid")?.append(card);bloomLoadWorkoutPlans();
  $("workout-plan-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,rows=bloomMeta("bloom_workout_plans",[])||[];rows.push({id:bloomNewId(),name:f.elements.namedItem("name").value.trim(),type:f.elements.namedItem("type").value,exercises:f.elements.namedItem("exercises").value.trim()});if(await bloomSaveMeta("bloom_workout_plans",rows)){toast("Workout plan saved");bloomLoadWorkoutPlans()}});
  $("workout-plan-list").addEventListener("click",async e=>{const start=e.target.closest("[data-start-plan]"),del=e.target.closest("[data-delete-workout-plan]"),removeExercise=e.target.closest("[data-delete-plan-exercise]");let rows=bloomMeta("bloom_workout_plans",[])||[];if(removeExercise){const plan=rows.find(x=>x.id===removeExercise.dataset.deletePlanExercise);if(!plan)return;const lines=String(plan.exercises||"").split(/\n|,/).map(x=>x.trim()).filter(Boolean);lines.splice(Number(removeExercise.dataset.exerciseIndex),1);plan.exercises=lines.join("\n");if(await bloomSaveMeta("bloom_workout_plans",rows)){toast("Exercise removed from your saved workout");bloomLoadWorkoutPlans()}return;}if(del){rows=rows.filter(x=>x.id!==del.dataset.deleteWorkoutPlan);if(await bloomSaveMeta("bloom_workout_plans",rows)){toast("Plan deleted");bloomLoadWorkoutPlans()}return;}if(start){const p=rows.find(x=>x.id===start.dataset.startPlan);if(!p)return;const r=await db.from("workouts").insert({user_id:user.id,workout_date:today(),workout_type:p.type,duration_minutes:0,notes:p.name+"\n"+p.exercises});if(r.error)return toast(r.error.message);toast("Workout added to your diary");loadWorkouts()}});
 }
};
const bloomBaseShow=show;
show = function(page){
 bloomBaseShow(page);
 const titles={calendar:"Your calendar.",measurements:"Your measurements.",mealplan:"Plan your meals.",reports:"Your reports."};
 if(titles[page])$("page-title").textContent=titles[page];
};


/* BLOOM everyday + challenge expansion */
templates.challenges = '<div class="grid"><article class="card wide welcome"><p class="eyebrow">YOUR CHALLENGE SPACE</p><h2>Show up for yourself.</h2><p>Run 75 Hard or create a challenge that fits your own goals. Your food, workouts, habits and progress stay connected.</p></article><article class="card"><p class="eyebrow">START A CHALLENGE</p><h2>Choose your journey</h2><form id="challenge-start-form" class="form"><label>Challenge<select name="kind"><option value="75hard">75 Hard</option><option value="custom">Custom challenge</option></select></label><label>Challenge name<input name="name" maxlength="60" placeholder="e.g. My consistency challenge"></label><label>Start date<input name="start" type="date" required></label><label>Duration (days)<input name="duration" type="number" min="1" max="365" value="75" required></label><label>Daily tasks<textarea name="tasks" rows="5" placeholder="One outdoor workout&#10;Read 10 pages&#10;Drink my water target"></textarea></label><button class="primary">Start challenge</button></form></article><article class="card"><p class="eyebrow">YOUR CURRENT CHALLENGE</p><h2 id="challenge-name">No active challenge</h2><div id="challenge-overview"><p>Choose a challenge to begin tracking your days.</p></div><button type="button" class="secondary hidden" id="challenge-restart">Restart challenge</button><button type="button" class="text-button hidden" id="challenge-end">End challenge</button></article><article class="card wide"><div class="card-heading"><div><p class="eyebrow">DAILY CHECKLIST</p><h2>Daily commitments</h2></div><span class="pill" id="challenge-check-count">0 completed</span></div><p id="challenge-day-label" class="muted">Start a challenge to see your daily tasks.</p><div id="challenge-task-list" class="challenge-task-list"></div><p id="challenge-day-status" class="hint" aria-live="polite"></p></article><article class="card wide"><p class="eyebrow">YOUR CONSISTENCY</p><h2>Challenge calendar</h2><div id="challenge-history" class="challenge-history"></div></article></div>';
templates.wellbeing = '<div class="grid"><article class="card wide welcome"><p class="eyebrow">YOUR WELLBEING</p><h2>How are you feeling?</h2><p>Track the things that influence your training and everyday energy. There are no good or bad scores.</p></article><article class="card"><p class="eyebrow">DAILY CHECK-IN</p><h2>A daily check-in.</h2><form id="wellbeing-form" class="form"><label>Sleep (hours)<input name="sleep" type="number" min="0" max="24" step=".25" placeholder="e.g. 8"></label><label>Mood<select name="mood"><option value="">Choose mood</option><option>Great</option><option>Good</option><option>Okay</option><option>Low</option><option>Stressed</option></select></label><label>Energy<select name="energy"><option value="">Choose energy</option><option>High</option><option>Good</option><option>Average</option><option>Low</option></select></label><label>Stress<select name="stress"><option value="">Choose stress level</option><option>Low</option><option>Moderate</option><option>High</option></select></label><label>Soreness<select name="soreness"><option value="">Choose soreness</option><option>None</option><option>Mild</option><option>Moderate</option><option>High</option></select></label><label>Notes<textarea name="notes" rows="3" placeholder="Anything you want to remember about today…"></textarea></label><button class="primary">Save check-in</button></form></article><article class="card"><p class="eyebrow">RECENT CHECK-INS</p><h2>Your patterns</h2><div id="wellbeing-history"></div></article><article class="card wide"><p class="eyebrow">A GENTLE REMINDER</p><h2>Recovery is part of progress.</h2><p>Use these check-ins to notice patterns, not to judge yourself. Rest, food and sleep all matter alongside training.</p></article></div>';
function bloomChallenge(){return bloomMeta("bloom_challenge",null);}
function bloomChallengeLogs(){return bloomMeta("bloom_challenge_logs",{})||{};}
function bloomChallengeTasks(ch){if(!ch)return [];if(Array.isArray(ch.tasks)&&ch.tasks.length)return ch.tasks;return ["Complete a 45-minute workout","Complete a 45-minute outdoor workout","Drink 1 US gallon (3.8L) of water, if appropriate for you","Follow my chosen diet","Read 10 pages of a non-fiction book","Take a progress photo","No alcohol or cheat meals"];}
function bloomChallengeDay(date,ch){const a=new Date(ch.start+"T12:00:00"),b=new Date(date+"T12:00:00");return Math.floor((b-a)/86400000)+1;}
function bloomRenderChallenge(){
 const ch=bloomChallenge(),host=$("challenge-overview");if(!host)return;const name=$("challenge-name"),tasks=$("challenge-task-list"),logs=bloomChallengeLogs(),date=today();
 if(!ch){name.textContent="No active challenge";host.innerHTML="<p>Choose 75 Hard or create your own challenge to get started.</p>";tasks.innerHTML="";$("challenge-day-label").textContent="Your daily checklist will appear here.";$("challenge-check-count").textContent="0 completed";$("challenge-restart").classList.add("hidden");$("challenge-end").classList.add("hidden");$("challenge-history").innerHTML="";return;}
 const day=bloomChallengeDay(date,ch),duration=Number(ch.duration)||75,completedDays=Object.keys(logs).filter(d=>logs[d]?.completed&&d>=ch.start&&d<=date).length,missed=day>1&&Array.from({length:Math.min(day-1,365)},(_,i)=>{const d=new Date(ch.start+"T12:00:00");d.setDate(d.getDate()+i);return d.toISOString().slice(0,10)}).some(d=>!logs[d]?.completed);
 name.textContent=ch.name||(ch.kind==="75hard"?"75 Hard":"My challenge");const active=day>=1&&day<=duration;
 host.innerHTML='<div class="challenge-stat-grid"><div><strong>'+Math.max(0,Math.min(day,duration))+'</strong><small>Current day</small></div><div><strong>'+Math.max(0,duration-day+1)+'</strong><small>Days remaining</small></div><div><strong>'+completedDays+'</strong><small>Days completed</small></div></div><div class="nutrition-progress"><i style="width:'+Math.min(100,completedDays/duration*100)+'%"></i></div><p class="hint">'+(active?(missed?"A previous day is incomplete. Check your challenge rules and restart if required.":"Keep showing up, one day at a time."):"Challenge dates are complete.")+'</p>';
 $("challenge-day-label").textContent=active?"Day "+day+" of "+duration+" · "+bloomDateLabel(date,{weekday:"long",day:"numeric",month:"long"}):"This challenge is not active today.";
 const dayLog=logs[date]||{},list=bloomChallengeTasks(ch);tasks.innerHTML=active?list.map((t,i)=>'<label class="challenge-task"><input type="checkbox" data-challenge-task="'+i+'" '+(dayLog.tasks?.[i]?"checked":"")+'><span>'+esc(t)+'</span></label>').join(""):'<p>This challenge is not active today.</p>';
 const count=list.filter((_,i)=>dayLog.tasks?.[i]).length;$("challenge-check-count").textContent=count+" / "+list.length+" completed";$("challenge-day-status").textContent=count===list.length?"All daily tasks completed — lovely work!":count+" of "+list.length+" tasks completed today.";
 $("challenge-restart").classList.remove("hidden");$("challenge-end").classList.remove("hidden");
 $("challenge-history").innerHTML=Array.from({length:duration},(_,i)=>{const d=new Date(ch.start+"T12:00:00");d.setDate(d.getDate()+i);const key=d.toISOString().slice(0,10);return '<span class="challenge-calendar-day '+(logs[key]?.completed?"is-complete":key===date?"is-today":"")+'" title="'+key+'">'+(i+1)+'</span>'}).join("");
}
async function bloomSaveChallengeTask(index,checked){const ch=bloomChallenge();if(!ch)return;const logs=bloomChallengeLogs(),date=today(),entry=logs[date]||{tasks:{}};entry.tasks=entry.tasks||{};entry.tasks[index]=checked;const list=bloomChallengeTasks(ch),count=list.filter((_,i)=>entry.tasks[i]).length;entry.completed=count===list.length;logs[date]=entry;if(await bloomSaveMeta("bloom_challenge_logs",logs))bloomRenderChallenge();}
function bloomRenderWellbeing(){const history=bloomMeta("bloom_wellbeing",[])||[],host=$("wellbeing-history");if(!host)return;const todayEntry=history.find(x=>x.date===today()),form=$("wellbeing-form");if(todayEntry)["sleep","mood","energy","stress","soreness","notes"].forEach(k=>{const el=form.elements.namedItem(k);if(el)el.value=todayEntry[k]??"";});host.innerHTML=history.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10).map(x=>'<div class="entry"><div><b>'+bloomDateLabel(x.date,{weekday:"short",day:"numeric",month:"short"})+'</b><small>'+[x.sleep?x.sleep+"h sleep":"",x.mood,x.energy?"Energy: "+x.energy:"",x.stress?"Stress: "+x.stress:"",x.soreness?"Soreness: "+x.soreness:""].filter(Boolean).join(" · ")+'</small>'+(x.notes?'<small>'+esc(x.notes)+'</small>':"")+'</div></div>').join("")||"<p>Your check-ins will appear here.</p>";}
const bloomExpandedBind=bind;
bind=function(page){
 bloomExpandedBind(page);
 if(page==="challenges"){
  const form=$("challenge-start-form");form.elements.namedItem("start").value=today();
  form.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,kind=f.elements.namedItem("kind").value,duration=kind==="75hard"?75:Math.max(1,Math.min(365,Number(f.elements.namedItem("duration").value)||30)),name=f.elements.namedItem("name").value.trim()||(kind==="75hard"?"75 Hard":"My challenge"),custom=f.elements.namedItem("tasks").value.split(/\n|,/).map(x=>x.trim()).filter(Boolean);const tasks=kind==="75hard"?null:(custom.length?custom:["Move my body","Drink water","Read or learn something","Complete my daily habits"]);const ch={kind,name,start:f.elements.namedItem("start").value||today(),duration,tasks};if(await bloomSaveMeta("bloom_challenge",ch)){await bloomSaveMeta("bloom_challenge_logs",{});toast("Your challenge has started");bloomRenderChallenge();}});
  $("challenge-task-list").addEventListener("change",e=>{const c=e.target.closest("[data-challenge-task]");if(c)bloomSaveChallengeTask(Number(c.dataset.challengeTask),c.checked);});
  $("challenge-restart").addEventListener("click",async()=>{const ch=bloomChallenge();if(!ch)return;const next={...ch,start:today()};if(await bloomSaveMeta("bloom_challenge",next)&&await bloomSaveMeta("bloom_challenge_logs",{})){toast("Challenge restarted");bloomRenderChallenge();}});
  $("challenge-end").addEventListener("click",async()=>{if(!confirm("End your current challenge? Your past logs will remain saved."))return;if(await bloomSaveMeta("bloom_challenge",null)){toast("Challenge ended");bloomRenderChallenge();}});
  bloomRenderChallenge();
 }
 if(page==="wellbeing"){bloomRenderWellbeing();$("wellbeing-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,rows=bloomMeta("bloom_wellbeing",[])||[],entry={date:today()};["sleep","mood","energy","stress","soreness","notes"].forEach(k=>entry[k]=f.elements.namedItem(k).value);const next=[...rows.filter(x=>x.date!==today()),entry].sort((a,b)=>a.date.localeCompare(b.date));if(await bloomSaveMeta("bloom_wellbeing",next)){toast("Wellbeing check-in saved");bloomRenderWellbeing();}});}
};
const bloomExpandedShow=show;
show=function(page){bloomExpandedShow(page);if(page==="challenges"||page==="wellbeing")$("page-title").textContent=page==="challenges"?"Your challenge journey.":"Look after yourself.";};


// ─────────────────────────────────────────────────────────────

/* BLOOM refinement: simpler meal planning and a much broader gym library. */
const BLOOM_GYM_EXPANSION = [
["Barbell back squat","Lower body","squat barbell back squat"],["Front squat","Lower body","front squat"],["Smith machine squat","Lower body","smith squat"],["Hack squat","Lower body","hack squat machine"],["Belt squat","Lower body","belt squat"],["Sumo squat","Lower body","wide stance squat"],["Box squat","Lower body",""],["Leg press (wide stance)","Lower body",""],["Single-leg press","Lower body","unilateral leg press"],["Leg extension (single leg)","Lower body",""],["Seated leg curl","Lower body","hamstring curl"],["Lying leg curl","Lower body","prone leg curl"],["Standing calf raise","Lower body","calf machine"],["Seated calf raise","Lower body",""],["Donkey calf raise","Lower body",""],["Barbell Romanian deadlift","Lower body","RDL"],["Dumbbell deadlift","Lower body",""],["Conventional deadlift","Lower body","barbell deadlift"],["Sumo deadlift","Lower body",""],["Good morning","Lower body","barbell good morning"],["Glute bridge","Glutes","hip bridge"],["Barbell glute bridge","Glutes",""],["Smith machine hip thrust","Glutes","smith hip thrust"],["Dumbbell hip thrust","Glutes",""],["Single-leg hip thrust","Glutes",""],["Cable pull-through","Glutes","pull through"],["Cable glute kickback","Glutes","glute extension"],["Machine glute kickback","Glutes",""],["Seated hip abduction","Glutes","abductor machine"],["Standing cable hip abduction","Glutes",""],["Hip adduction","Lower body","adductor machine"],["Cable hip extension","Glutes",""],["45-degree hip extension","Glutes","back extension glute bias"],["Reverse hyperextension","Glutes","reverse hyper"],["Frog pumps","Glutes",""],["Curtsy step-up","Glutes",""],["Bulgarian split squat","Lower body","rear foot elevated split squat"],["Reverse lunge","Lower body",""],["Walking lunge","Lower body",""],["Forward lunge","Lower body",""],["Split squat","Lower body",""],["Step-up (dumbbell)","Lower body",""],["Dumbbell bench press","Upper body","flat dumbbell press"],["Barbell bench press","Upper body","bench press"],["Incline dumbbell press","Upper body","incline press"],["Incline barbell bench press","Upper body",""],["Decline bench press","Upper body",""],["Machine chest press","Upper body",""],["Incline machine press","Upper body",""],["Cable chest fly","Upper body","cable fly"],["Pec deck fly","Upper body","chest fly machine"],["Low-to-high cable fly","Upper body",""],["High-to-low cable fly","Upper body",""],["Push-up","Upper body","press up"],["Assisted dip","Upper body","dip machine"],["Chest dip","Upper body",""],["Pull-up","Upper body","chin up pullup"],["Assisted pull-up","Upper body",""],["Wide-grip lat pulldown","Upper body",""],["Close-grip lat pulldown","Upper body",""],["Neutral-grip lat pulldown","Upper body",""],["Single-arm lat pulldown","Upper body",""],["Straight-arm pulldown","Upper body",""],["Seated cable row (wide grip)","Upper body",""],["Seated cable row (close grip)","Upper body",""],["Single-arm cable row","Upper body",""],["Chest-supported row","Upper body",""],["Bent-over barbell row","Upper body","barbell row"],["Dumbbell single-arm row","Upper body","one arm row"],["T-bar row","Upper body",""],["Machine high row","Upper body",""],["Inverted row","Upper body","bodyweight row"],["Face pull","Upper body","rear delt cable pull"],["Reverse pec deck","Upper body","rear delt fly"],["Dumbbell lateral raise","Upper body","side raise"],["Cable lateral raise","Upper body",""],["Machine lateral raise","Upper body",""],["Dumbbell front raise","Upper body",""],["Arnold press","Upper body",""],["Barbell overhead press","Upper body","military press"],["Machine shoulder press","Upper body",""],["Seated dumbbell shoulder press","Upper body",""],["Upright row","Upper body",""],["Barbell shrug","Upper body","traps"],["Dumbbell shrug","Upper body",""],["Barbell bicep curl","Arms",""],["EZ-bar curl","Arms","ez curl"],["Dumbbell hammer curl","Arms","hammer curls"],["Incline dumbbell curl","Arms",""],["Preacher curl","Arms","preacher bench"],["Cable bicep curl","Arms",""],["Bayesian cable curl","Arms",""],["Concentration curl","Arms",""],["Reverse curl","Arms",""],["Rope tricep pushdown","Arms",""],["Straight-bar tricep pushdown","Arms",""],["V-bar tricep pushdown","Arms",""],["Overhead cable tricep extension","Arms",""],["Dumbbell overhead tricep extension","Arms",""],["Skull crusher","Arms","lying tricep extension"],["EZ-bar skull crusher","Arms",""],["Close-grip bench press","Arms",""],["Tricep kickback","Arms",""],["Bench dip","Arms",""],["Cable crunch","Core",""],["Machine crunch","Core",""],["Weighted crunch","Core",""],["Reverse crunch","Core",""],["Hanging knee raise","Core",""],["Hanging leg raise","Core",""],["Captain's chair knee raise","Core",""],["Ab wheel rollout","Core",""],["Russian twist","Core",""],["Bicycle crunch","Core",""],["Side plank","Core",""],["Cable woodchop","Core",""],["Pallof press","Core","anti rotation"],["Bird dog","Core",""],["Mountain climber","Core",""],["Back extension","Core","lower back"],["Treadmill run","Cardio","running"],["Incline treadmill walk","Cardio","incline walk"],["Stair climber","Cardio","stairmaster stepmill"],["Elliptical","Cardio","cross trainer"],["Rowing machine","Cardio","erg rower"],["Spin bike","Cardio","exercise bike cycling"],["Air bike","Cardio","assault bike"],["Ski erg","Cardio","ski machine"],["Battle ropes","Cardio",""],["Sled push","Cardio","prowler"],["Sled pull","Cardio",""],["Jump rope","Cardio","skipping"],["Box jump","Cardio",""],["Burpee","Cardio",""],["Kettlebell swing","Cardio",""],["Farmer's carry","Core","farmers walk"],["Dumbbell walking carry","Core",""]
];
const bloomOriginalExerciseLibrary = bloomExerciseLibrary;
bloomExerciseLibrary = function(){
 const existing=bloomOriginalExerciseLibrary()||[];
 const all=[...existing,...BLOOM_GYM_EXPANSION.map(([name,group,aliases])=>({id:name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),name,group,aliases}))];
 const seen=new Set();return all.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true;});
};
const bloomOriginalRenderStrength = bloomRenderStrength;
bloomRenderStrength = function(){
 const host=$("strength-library-list");if(!host)return;
 const filter=$("strength-filter")?.value||"All",query=($("strength-search")?.value||"").trim().toLowerCase();
 const words=query.split(/\s+/).filter(Boolean);
 const rows=bloomExerciseLibrary().filter(x=>{
  const searchable=[x.name,x.group,x.aliases||""].join(" ").toLowerCase();
  return (filter==="All"||x.group===filter)&&(!words.length||words.every(w=>searchable.includes(w)));
 });
 const logs=bloomStrengthLogs();
 host.innerHTML=rows.length?rows.map(x=>{const best=logs.filter(l=>l.exerciseId===x.id).reduce((m,l)=>Math.max(m,Number(l.weight)||0),0);return '<div class="strength-exercise"><div><b>'+esc(x.name)+'</b><small>'+esc(x.group)+(best?' · Best '+bloomFmt(best)+' kg':'')+'</small></div><button type="button" class="secondary" data-log-exercise="'+esc(x.id)+'">Log sets</button></div>'}).join(""):'<p>No exercises match that search. Try a shorter name or another term.</p>';
 const history=$("strength-history");if(history)history.innerHTML=logs.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12).map(x=>'<div class="entry"><span><b>'+esc(x.exercise)+'</b><small>'+bloomDateLabel(x.date,{day:"numeric",month:"short"})+' · '+x.sets+' × '+x.reps+' · '+x.weight+' kg</small></span><button class="text-button" type="button" data-delete-strength="'+esc(x.id)+'">Delete</button></div>').join("")||'<p>Your logged sets will appear here.</p>';
};
// BLOOM COMPLETE: strength library, saved meals, progress insights,
// daily guidance, weekly review and account data export.
// User-owned feature data is stored in Supabase account metadata.
// ─────────────────────────────────────────────────────────────
const BLOOM_EXERCISES = [
 ["Barbell hip thrust","Glutes"],["Dumbbell Romanian deadlift","Glutes"],["Cable kickback","Glutes"],["Hip abduction","Glutes"],["Goblet squat","Lower body"],["Leg press","Lower body"],["Leg extension","Lower body"],["Leg curl","Lower body"],["Step-up","Lower body"],["Lat pulldown","Upper body"],["Seated cable row","Upper body"],["Dumbbell shoulder press","Upper body"],["Chest press","Upper body"],["Bicep curl","Arms"],["Tricep pushdown","Arms"],["Plank","Core"],["Dead bug","Core"],["Treadmill walk","Cardio"],["Cycling","Cardio"]
];
function bloomExerciseLibrary(){return bloomMeta("bloom_exercise_library",BLOOM_EXERCISES.map(([name,group])=>({id:name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),name,group})));}
function bloomStrengthLogs(){return bloomMeta("bloom_strength_logs",[])||[];}
function bloomRenderStrength(){
 const host=$("strength-library-list");if(!host)return;
 const filter=$("strength-filter")?.value||"All",query=($("strength-search")?.value||"").trim().toLowerCase();
 const rows=bloomExerciseLibrary().filter(x=>(filter==="All"||x.group===filter)&&(!query||x.name.toLowerCase().includes(query)));
 const logs=bloomStrengthLogs();
 host.innerHTML=rows.length?rows.map(x=>{const best=logs.filter(l=>l.exerciseId===x.id).reduce((m,l)=>Math.max(m,Number(l.weight)||0),0);return '<div class="strength-exercise"><div><b>'+esc(x.name)+'</b><small>'+esc(x.group)+(best?' · Best '+bloomFmt(best)+' kg':'')+'</small></div><button type="button" class="secondary" data-log-exercise="'+esc(x.id)+'">Log sets</button></div>'}).join(""):'<p>No exercises match that search.</p>';
 const history=$("strength-history");if(history)history.innerHTML=logs.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12).map(x=>'<div class="entry"><span><b>'+esc(x.exercise)+'</b><small>'+bloomDateLabel(x.date,{day:"numeric",month:"short"})+' · '+x.sets+' × '+x.reps+' · '+x.weight+' kg</small></span><button class="text-button" type="button" data-delete-strength="'+esc(x.id)+'">Delete</button></div>').join("")||'<p>Your logged sets will appear here.</p>';
}
function bloomRenderSavedMeals(){
 const host=$("saved-meal-list");if(!host)return;const rows=bloomMeta("bloom_saved_meals",[])||[];
 host.innerHTML=rows.length?rows.map((x,i)=>'<div class="food-favourite"><div class="food-favourite-copy"><b>'+esc(x.name)+'</b><small>'+Math.round(x.calories)+' kcal · P '+bloomFmt(x.protein)+'g · C '+bloomFmt(x.carbs)+'g · F '+bloomFmt(x.fats)+'g per serving</small></div><div class="food-favourite-actions"><button type="button" class="secondary" data-add-saved-meal="'+i+'">Add to diary</button><button type="button" class="text-button" data-delete-saved-meal="'+i+'">Remove</button></div></div>').join(""):'<p class="empty-meal">Save a regular meal or recipe here to log it again quickly.</p>';
}
function bloomRenderMeasurementChart(){
 const host=$("measurement-chart");if(!host)return;
 const metric=$("measurement-metric")?.value||"weight";
 const rows=(bloomMeta("bloom_measurements",[])||[]).filter(x=>x[metric]!==""&&x[metric]!=null&&Number.isFinite(Number(x[metric]))).sort((a,b)=>a.date.localeCompare(b.date)).slice(-12);
 if(!rows.length){host.innerHTML='<p>Add a few check-ins to see your trend here.</p>';return;}
 const vals=rows.map(x=>Number(x[metric])),min=Math.min(...vals),max=Math.max(...vals),range=max-min||1;
 host.innerHTML='<div class="measurement-plot">'+rows.map((x,i)=>'<div class="measurement-plot-point"><div class="measurement-plot-value">'+bloomFmt(vals[i])+'</div><div class="measurement-plot-track"><i style="height:'+Math.max(8,18+(vals[i]-min)/range*82)+'%"></i></div><small>'+bloomDateLabel(x.date,{day:"numeric",month:"short"})+'</small></div>').join("")+'</div><p class="hint">Showing '+rows.length+' most recent check-ins · '+(metric==="weight"?"kg":"cm")+'</p>';
}
function bloomBuildDailyFocus(){
 const habits=bloomMeta("bloom_daily_priorities",[])||[];
 const defaults=["Plan one thing that matters today","Move in a way that feels good","Make time for a balanced meal"];
 return '<article class="card wide daily-focus-card"><div class="card-heading"><div><p class="eyebrow">YOUR PERSONAL ASSISTANT</p><h2>Today’s focus</h2><p>A few useful prompts to keep your day on track.</p></div><span class="pill">'+bloomDateLabel(today(),{weekday:"short",day:"numeric",month:"short"})+'</span></div><div class="daily-focus-list">'+defaults.map((x,i)=>'<label><input type="checkbox" data-focus-check="'+i+'" '+(habits.includes(i)?"checked":"")+'><span>'+x+'</span></label>').join("")+'</div><p class="hint">Your check-ins are yours to shape. These are gentle prompts, not rules.</p></article>';
}
function bloomRenderWeeklyReview(){
 const host=$("weekly-review");if(!host)return;
 const logs=bloomStrengthLogs(),since=new Date(Date.now()-6*86400000).toISOString().slice(0,10),recent=logs.filter(x=>x.date>=since);
 const sessions=new Set(recent.map(x=>x.date)).size,sets=recent.reduce((n,x)=>n+Number(x.sets||0),0);
 const meals=bloomMeta("bloom_saved_meals",[])||[];
 host.innerHTML='<div class="weekly-review-grid"><div><strong>'+sessions+'</strong><small>Strength days logged</small></div><div><strong>'+sets+'</strong><small>Working sets logged</small></div><div><strong>'+meals.length+'</strong><small>Saved meals</small></div></div><p class="hint">Your weekly reset: review what felt good, choose a training focus and save a meal plan for the week ahead.</p><button type="button" class="secondary" id="weekly-reset-button">Create my weekly reset</button><p id="weekly-reset-message" class="hint" aria-live="polite"></p>';
}
const bloomPreviousLoadDashboard=loadDashboard;
loadDashboard=async function(){
 await bloomPreviousLoadDashboard();
 const week=$("dashboard-week")?.closest(".card");
 if(week&&!$("daily-focus-mount")){const mount=document.createElement("div");mount.id="daily-focus-mount";mount.innerHTML=bloomBuildDailyFocus();week.parentElement.insertBefore(mount,week);}
};
const bloomPreviousRenderMeasurements=bloomRenderMeasurements;
bloomRenderMeasurements=function(){bloomPreviousRenderMeasurements();bloomRenderMeasurementChart();};
const bloomPreviousLoadReports=bloomLoadReports;
bloomLoadReports=async function(){await bloomPreviousLoadReports();bloomRenderWeeklyReview();};
const bloomPreviousShowComplete=show;
show=function(page){
 bloomPreviousShowComplete(page);
 if(page==="workouts"){
  const grid=$("content").querySelector(".grid");
  if(grid&&!$("strength-training-card")){
   const card=document.createElement("article");card.className="card wide";card.id="strength-training-card";
   card.innerHTML='<div class="card-heading"><div><p class="eyebrow">STRENGTH STUDIO</p><h2>Exercise library</h2><p>Choose an exercise and record your working sets, reps and weight.</p></div></div><div class="strength-tools"><input id="strength-search" placeholder="Find an exercise…" aria-label="Search exercises"><select id="strength-filter" aria-label="Filter exercise category"><option>All</option><option>Glutes</option><option>Lower body</option><option>Upper body</option><option>Arms</option><option>Core</option><option>Cardio</option></select></div><div id="strength-library-list"></div><div class="strength-log-panel hidden" id="strength-log-panel"><h3 id="strength-log-title">Log exercise</h3><form id="strength-log-form" class="strength-log-form"><label>Sets<input name="sets" type="number" min="1" max="30" value="3" required></label><label>Reps<input name="reps" type="number" min="1" max="100" value="10" required></label><label>Weight (kg)<input name="weight" type="number" min="0" step=".5" value="0" required></label><button class="primary">Save sets</button></form><div class="rest-timer"><b id="rest-timer-display">01:30</b><button type="button" class="secondary" id="rest-timer-start">Start 90-sec rest</button><button type="button" class="text-button" id="rest-timer-reset">Reset</button></div></div><h3>Recent strength log</h3><div id="strength-history"></div>';
   grid.append(card);
   $("strength-search").addEventListener("input",bloomRenderStrength);$("strength-filter").addEventListener("change",bloomRenderStrength);
   $("strength-library-list").addEventListener("click",e=>{const b=e.target.closest("[data-log-exercise]");if(!b)return;const ex=bloomExerciseLibrary().find(x=>x.id===b.dataset.logExercise);if(!ex)return;window.bloomActiveExercise=ex;$("strength-log-title").textContent="Log "+ex.name;$("strength-log-panel").classList.remove("hidden");$("strength-log-panel").scrollIntoView({behavior:"smooth",block:"center"});});
   $("strength-log-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,ex=window.bloomActiveExercise;if(!ex)return;const rows=bloomStrengthLogs();rows.push({id:bloomNewId(),date:today(),exerciseId:ex.id,exercise:ex.name,sets:Number(f.elements.sets.value),reps:Number(f.elements.reps.value),weight:Number(f.elements.weight.value)});if(await bloomSaveMeta("bloom_strength_logs",rows)){const r=await db.from("workouts").insert({user_id:user.id,workout_date:today(),workout_type:"Strength training",duration_minutes:0,notes:ex.name+" · "+f.elements.sets.value+" sets × "+f.elements.reps.value+" reps · "+f.elements.weight.value+" kg"});if(r.error)toast("Strength log saved, but workout diary could not update: "+r.error.message);else toast("Strength sets saved");bloomRenderStrength();}});
   $("strength-history").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-strength]");if(!b)return;const rows=bloomStrengthLogs().filter(x=>x.id!==b.dataset.deleteStrength);if(await bloomSaveMeta("bloom_strength_logs",rows)){toast("Strength entry removed");bloomRenderStrength();}});
   let restRemaining=90,restInterval=null;const display=$("rest-timer-display"),start=$("rest-timer-start");
   const renderTimer=()=>display.textContent=String(Math.floor(restRemaining/60)).padStart(2,"0")+":"+String(restRemaining%60).padStart(2,"0");
   start.addEventListener("click",()=>{if(restInterval){clearInterval(restInterval);restInterval=null;start.textContent="Resume rest";return;}start.textContent="Pause rest";restInterval=setInterval(()=>{restRemaining--;renderTimer();if(restRemaining<=0){clearInterval(restInterval);restInterval=null;start.textContent="Start again";toast("Rest timer complete");}},1000);});
   $("rest-timer-reset").addEventListener("click",()=>{if(restInterval)clearInterval(restInterval);restInterval=null;restRemaining=90;renderTimer();start.textContent="Start 90-sec rest";});renderTimer();bloomRenderStrength();
  }
 }
 if(page==="nutrition"){
  $("meal-list").addEventListener("click",e=>{const b=e.target.closest("[data-log-meal]");if(!b)return;const type=b.dataset.logMeal,select=$("portion-meal-type");if(select)select.value=type;const search=$("food-search-form");search?.scrollIntoView({behavior:"smooth",block:"center"});search?.elements.namedItem("query")?.focus({preventScroll:true});$("food-search-status").textContent="Logging "+type.toLowerCase()+". Search for the food or product you ate.";});
  const card=document.createElement("article");card.className="card saved-meals-card wide";card.innerHTML='<div class="card-heading"><div><p class="eyebrow">YOUR RECIPE COLLECTION</p><h2>Saved meals & recipes</h2><p>Save a meal with its macros, then add it to your diary whenever you have it.</p></div></div><form id="saved-meal-form" class="saved-meal-form"><label>Meal or recipe name<input name="name" required placeholder="e.g. Chicken and rice bowl"></label><label>Calories per serving<input name="calories" type="number" min="0" required></label><label>Protein (g)<input name="protein" type="number" min="0" step=".1"></label><label>Carbs (g)<input name="carbs" type="number" min="0" step=".1"></label><label>Fat (g)<input name="fats" type="number" min="0" step=".1"></label><button class="primary">Save meal</button></form><div id="saved-meal-list"></div>';
  $("content").append(card);bloomRenderSavedMeals();
  $("saved-meal-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,rows=bloomMeta("bloom_saved_meals",[])||[];rows.push({id:bloomNewId(),name:f.elements.name.value.trim(),calories:Number(f.elements.calories.value)||0,protein:Number(f.elements.protein.value)||0,carbs:Number(f.elements.carbs.value)||0,fats:Number(f.elements.fats.value)||0});if(await bloomSaveMeta("bloom_saved_meals",rows)){toast("Meal saved");f.reset();bloomRenderSavedMeals();}});
  $("saved-meal-list").addEventListener("click",async e=>{const add=e.target.closest("[data-add-saved-meal]"),del=e.target.closest("[data-delete-saved-meal]");let rows=bloomMeta("bloom_saved_meals",[])||[];if(add){const x=rows[Number(add.dataset.addSavedMeal)];if(!x)return;const r=await db.from("meals").insert({user_id:user.id,meal_date:today(),name:x.name,meal_type:"Meal",calories:x.calories,protein:x.protein,carbs:x.carbs,fats:x.fats,fibre:0});if(r.error)return toast(r.error.message);toast("Saved meal added to today's diary");loadMeals();return;}if(del){rows.splice(Number(del.dataset.deleteSavedMeal),1);if(await bloomSaveMeta("bloom_saved_meals",rows)){toast("Saved meal removed");bloomRenderSavedMeals();}}});
 }
 if(page==="measurements"){
  const host=$("measurement-history")?.parentElement;
  if(host&&!$("measurement-chart-card")){const card=document.createElement("article");card.className="card wide";card.id="measurement-chart-card";card.innerHTML='<div class="card-heading"><div><p class="eyebrow">YOUR TRENDS</p><h2>Progress over time</h2></div><select id="measurement-metric"><option value="weight">Weight (kg)</option><option value="waist">Waist (cm)</option><option value="hips">Hips (cm)</option><option value="thigh">Thigh (cm)</option><option value="arm">Arm (cm)</option></select></div><div id="measurement-chart"></div>';host.parentElement.append(card);$("measurement-metric").addEventListener("change",bloomRenderMeasurementChart);bloomRenderMeasurementChart();}
 }
 if(page==="reports"){const host=$("weekly-review-slot");if(host&&!$("weekly-review-card")){const card=document.createElement("article");card.className="card wide weekly-review-card";card.id="weekly-review-card";card.innerHTML='<div class="card-heading"><div><p class="eyebrow">A MOMENT TO RESET</p><h2>Your weekly review</h2><p>Use your recent activity to shape a realistic week ahead.</p></div></div><div id="weekly-review">Building your summary…</div>';host.append(card);bloomRenderWeeklyReview();}}
 if(page==="profile"){
  const host=$("content").querySelector(".grid");if(host&&!$("export-data-button")){const card=document.createElement("article");card.className="card wide";card.innerHTML='<p class="eyebrow">YOUR DATA</p><h2>Take your data with you</h2><p>Download a copy of your BLOOM account data and personal logs.</p><button class="secondary" id="export-data-button" type="button">Export my BLOOM data</button>';host.append(card);$("export-data-button").addEventListener("click",async()=>{const [meals,workouts,habits,journal]=await Promise.all([db.from("meals").select("*").eq("user_id",user.id),db.from("workouts").select("*").eq("user_id",user.id),db.from("habits").select("*").eq("user_id",user.id),db.from("journal_entries").select("*").eq("user_id",user.id)]);const err=[meals,workouts,habits,journal].find(x=>x.error);if(err)return toast("Export failed: "+err.error.message);const payload={exportedAt:new Date().toISOString(),account:user.email,meals:meals.data,workouts:workouts.data,habits:habits.data,journal:journal.data,personalMetadata:user.user_metadata};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="bloom-data-export-"+today()+".json";link.click();URL.revokeObjectURL(url);toast("Your BLOOM data export is ready");});}
 }
 if(page==="today"){
  const mount=$("daily-focus-mount");if(mount){mount.innerHTML=bloomBuildDailyFocus();mount.addEventListener("change",async e=>{const c=e.target.closest("[data-focus-check]");if(!c)return;let rows=bloomMeta("bloom_daily_priorities",[])||[];rows=c.checked?[...new Set([...rows,Number(c.dataset.focusCheck)])]:rows.filter(x=>x!==Number(c.dataset.focusCheck));await bloomSaveMeta("bloom_daily_priorities",rows);});}
 }
 if(page==="reports"){$("weekly-review")?.addEventListener("click",e=>{if(e.target.closest("#weekly-reset-button")){$("weekly-reset-message").textContent="This week: review your training consistency, choose your next workout focus, and plan a few easy meals. Your summary is based on the strength logs and saved meals in BLOOM.";}});}
};

/* Four clear meal slots with direct logging actions. */
async function loadMeals(){
 const {data,error}=await db.from("meals").select("*").eq("meal_date",today()).order("created_at");
 if(error)return toast(error.message);
 const meals=data||[],types=["Breakfast","Lunch","Dinner","Snack"],goals=bloomNutritionGoals();
 const totals={calories:0,protein:0,carbs:0,fats:0,fibre:0};
 meals.forEach(m=>bloomNutrients.forEach(k=>totals[k]+=Number(m[k]||0)));
 const target=Number(goals.calories)||0;
 $("nutrition-date").textContent=new Date(today()+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
 $("cal-total").textContent=Math.round(totals.calories).toLocaleString("en-GB");
 $("cal-goal-display").textContent=target?target.toLocaleString("en-GB")+" kcal":"Not set";
 $("cal-remaining").textContent=target?(target>=totals.calories?Math.round(target-totals.calories).toLocaleString("en-GB")+" kcal left":Math.round(totals.calories-target).toLocaleString("en-GB")+" kcal over target"):"Add your daily calorie target";
 $("cal-progress").style.width=Math.min(100,target?totals.calories/target*100:0)+"%";
 $("macro-summary").innerHTML=[["Protein","protein"],["Carbs","carbs"],["Fat","fats"]].map(([label,key])=>'<div class="macro-item"><b>'+bloomFmt(totals[key])+'g</b><span>'+label+(goals[key]?' / '+bloomFmt(goals[key])+'g':'')+'</span>'+(goals[key]?'<div class="week-track"><i style="width:'+Math.min(100,totals[key]/goals[key]*100)+'%"></i></div>':'')+'</div>').join("");
 const count=$("diary-item-count");if(count)count.textContent=meals.length+" "+(meals.length===1?"food":"foods");
 $("meal-list").innerHTML=types.map(type=>{
  const entries=meals.filter(m=>String(m.meal_type||"Snack").toLowerCase()===type.toLowerCase());
  const sum=entries.reduce((acc,m)=>{["calories","protein","carbs","fats"].forEach(k=>acc[k]+=Number(m[k]||0));return acc;},{calories:0,protein:0,carbs:0,fats:0});
  return '<section class="diary-meal-slot"><div class="diary-meal-heading"><div><span class="diary-meal-mark">'+({Breakfast:"01",Lunch:"02",Dinner:"03",Snack:"04"}[type])+'</span><div><h3>'+type+'</h3><small>'+entries.length+' '+(entries.length===1?"item":"items")+' · '+Math.round(sum.calories)+' kcal</small></div></div><button type="button" class="primary diary-log-button" data-log-meal="'+type+'">＋ Log food</button></div>'+(entries.length?'<div class="diary-meal-entries">'+entries.map(m=>'<div class="diary-food-entry"><div><b>'+esc(m.name)+'</b><small>'+Math.round(Number(m.calories)||0)+' kcal · P '+bloomFmt(m.protein)+'g · C '+bloomFmt(m.carbs)+'g · F '+bloomFmt(m.fats)+'g</small></div><div class="diary-food-actions"><button type="button" class="text-button" data-edit-food="'+m.id+'">Edit</button><button type="button" class="text-button" data-delete-food="'+m.id+'">Remove</button></div></div>').join("")+'</div>':'<p class="diary-meal-empty">Nothing logged yet. Tap Log food to add your first item.</p>')+'<div class="diary-meal-macros"><span>P <b>'+bloomFmt(sum.protein)+'g</b></span><span>C <b>'+bloomFmt(sum.carbs)+'g</b></span><span>F <b>'+bloomFmt(sum.fats)+'g</b></span></div></section>';
 }).join("");
 const water=Number(user.user_metadata?.bloom_water?.[today()]||0);$("water-total").textContent=(water/1000).toFixed(2)+" L";$("water-progress").style.width=Math.min(100,water/2000*100)+"%";
 const form=$("nutrition-goals-form");form.elements.namedItem("calories").value=goals.calories||"";
 const macroValues=["protein","carbs","fats"].some(k=>Number(goals[k])>0)?goals:bloomMacroValues(goals.calories);
 ["protein","carbs","fats"].forEach(k=>form.elements.namedItem(k).value=Number(macroValues[k]||0).toFixed(1));
 const macroCheck=$("macro-calorie-check");if(macroCheck&&goals.calories){const actual=bloomMacroCalories(macroValues);macroCheck.textContent="Macros provide "+Math.round(actual)+" of "+Math.round(goals.calories)+" kcal";macroCheck.classList.toggle("is-balanced",Math.abs(actual-goals.calories)<=2);macroCheck.classList.toggle("is-unbalanced",Math.abs(actual-goals.calories)>2);}
 bloomRenderFoodFavourites();
}

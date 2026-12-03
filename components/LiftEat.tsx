"use client";

import { useEffect, useMemo, useState } from "react";
import type { CustomExerciseInfo, CustomFood, FavoriteFood, FoodEntry, Goals, Routine, SavedMeal, WeightEntry, Workout } from "@/lib/types";
import { DEFAULT_GOALS, clearAll, dayKey, load, replaceAll, save, type AppData } from "@/lib/storage";
import { burned, finishWorkout, startWorkout, summarize, type WorkoutSummary } from "@/lib/workouts";
import type { Profile } from "@/lib/calc";
import DaySummary from "./DaySummary";
import FoodTab from "./FoodTab";
import TrainTab from "./TrainTab";
import ProgressTab from "./ProgressTab";
import Account from "./Account";
import type { SignedInUser } from "./AccountSync";
import { openedForRecovery, supabase } from "@/lib/supabase";
import { startSync, type SyncStatus } from "@/lib/sync";
import { validProfile } from "@/lib/calc";
import AuthScreen from "./AuthScreen";
import Onboarding from "./Onboarding";
import TabBar, { TAB_LABELS, type Tab } from "./TabBar";
import { minutes } from "@/lib/workouts";
import NewPassword from "./NewPassword";
import { dayLabel, shiftDay } from "@/lib/days";


export default function LiftEat() {
  const today = dayKey(new Date());
  const [tab, setTab] = useState<Tab>("food");
  /** The day shown in the summary and the food list (today by default). */
  const [viewDay, setViewDay] = useState(today);
  const [days, setDays] = useState<Record<string, FoodEntry[]>>({});
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [active, setActive] = useState<Workout | null>(null);
  const [profile, setProfile] = useState<Partial<Profile> | null>(null);
  const [name, setName] = useState("");
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [customExercises, setCustomExercises] = useState<string[]>([]);
  const [customExerciseInfo, setCustomExerciseInfo] = useState<Record<string, CustomExerciseInfo>>({});
  const [customFoods, setCustomFoods] = useState<CustomFood[]>([]);
  const [water, setWater] = useState<Record<string, number>>({});
  const [savedMeals, setSavedMeals] = useState<SavedMeal[]>([]);
  const [favorites, setFavorites] = useState<FavoriteFood[]>([]);
  const [loaded, setLoaded] = useState(false);

  const apply = (s: AppData) => {
    setDays(s.days);
    setGoals(s.goals);
    setWorkouts(s.workouts);
    setActive(s.active);
    setProfile(s.profile);
    setName(s.name);
    setWeights(s.weights);
    setRoutines(s.routines);
    setCustomExercises(s.customExercises);
    setCustomExerciseInfo(s.customExerciseInfo);
    setCustomFoods(s.customFoods);
    setWater(s.water);
    setSavedMeals(s.savedMeals);
    setFavorites(s.favorites);
  };

  useEffect(() => {
    const s = load();
    apply(s);
    setLoaded(true);
    if (s.active) setTab("train");
  }, []);

  // Account: follow the sign-in state, and sync while signed in.
  const sb = supabase();
  const [user, setUser] = useState<SignedInUser | null>(null);
  const [authChecked, setAuthChecked] = useState(!sb);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  /** True once the first download from the account finished (or failed), so onboarding never shows before it. */
  const [firstSync, setFirstSync] = useState(false);
  /** Opened via a password-reset link: ask for a new password first. */
  const [recovering, setRecovering] = useState(openedForRecovery);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    const toUser = (u: { id: string; email?: string } | null | undefined) => (u ? { id: u.id, email: u.email ?? "" } : null);
    sb.auth.getSession().then(({ data }) => {
      setUser(toUser(data.session?.user));
      setAuthChecked(true);
    });
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      setUser(toUser(session?.user));
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const userId = user?.id;
  useEffect(() => {
    const sb = supabase();
    setFirstSync(false);
    if (!sb || !userId) {
      setSyncStatus(null);
      return;
    }
    return startSync(sb, userId, apply, (st) => {
      setSyncStatus(st);
      if (st.state !== "syncing") setFirstSync(true);
    });
  }, [userId]);

  const entries = days[viewDay] ?? [];
  const setDayEntries = (next: FoodEntry[]) => {
    const d = { ...days, [viewDay]: next };
    setDays(d);
    save({ days: d });
  };
  const updateGoals = (g: Goals) => {
    setGoals(g);
    save({ goals: g });
  };
  const saveProfile = (p: Profile, g: Goals) => {
    setProfile(p);
    setGoals(g);
    save({ profile: p, goals: g });
  };
  const updateActive = (w: Workout | null) => {
    setActive(w);
    save({ active: w });
  };
  const [summary, setSummary] = useState<WorkoutSummary | null>(null);
  const finish = () => {
    if (!active) return;
    const done = finishWorkout(active);
    if (done.exercises.length) setSummary(summarize(done, workouts, profile?.weightKg));
    window.scrollTo({ top: 0 });
    const next = done.exercises.length ? [...workouts, done] : workouts;
    setWorkouts(next);
    setActive(null);
    save({ workouts: next, active: null });
  };
  /** Own exercises: add, change (a new name carries over to history and plans) and remove. */
  const addCustom = (n: string, info?: CustomExerciseInfo) => {
    const next = customExercises.includes(n) ? customExercises : [...customExercises, n];
    const nextInfo = info ? { ...customExerciseInfo, [n]: info } : customExerciseInfo;
    setCustomExercises(next);
    setCustomExerciseInfo(nextInfo);
    save({ customExercises: next, customExerciseInfo: nextInfo, deletedExercises: load().deletedExercises.filter((x) => x !== n) });
  };
  const editCustom = (old: string, n: string, info: CustomExerciseInfo) => {
    const nextList = customExercises.map((x) => (x === old ? n : x));
    const { [old]: _gone, ...rest } = customExerciseInfo;
    void _gone;
    const nextInfo = { ...rest, [n]: info };
    const patch: Partial<AppData> = { customExercises: nextList, customExerciseInfo: nextInfo };
    if (n !== old) {
      const rename = (w: Workout): Workout => ({ ...w, exercises: w.exercises.map((e) => (e.title === old ? { ...e, title: n } : e)) });
      const nextWorkouts = workouts.map(rename);
      const nextActive = active ? rename(active) : null;
      const nextRoutines = routines.map((r) => ({ ...r, exercises: r.exercises.map((x) => (x === old ? n : x)) }));
      setWorkouts(nextWorkouts);
      setActive(nextActive);
      setRoutines(nextRoutines);
      Object.assign(patch, {
        workouts: nextWorkouts, active: nextActive, routines: nextRoutines,
        deletedExercises: [...load().deletedExercises.filter((x) => x !== n), old].slice(-500),
      });
    }
    setCustomExercises(nextList);
    setCustomExerciseInfo(nextInfo);
    save(patch);
  };
  const deleteCustom = (n: string) => {
    const nextList = customExercises.filter((x) => x !== n);
    const { [n]: _gone, ...nextInfo } = customExerciseInfo;
    void _gone;
    setCustomExercises(nextList);
    setCustomExerciseInfo(nextInfo);
    save({ customExercises: nextList, customExerciseInfo: nextInfo, deletedExercises: [...load().deletedExercises, n].slice(-500) });
  };
  const remove = (id: string) => {
    const next = workouts.filter((w) => w.id !== id);
    setWorkouts(next);
    save({ workouts: next, deletedWorkouts: [...load().deletedWorkouts, id].slice(-1000) });
  };

  const todayWorkouts = useMemo(
    () => workouts.filter((w) => dayKey(new Date(w.start_time)) === viewDay),
    [workouts, viewDay],
  );
  const bodyKg = profile?.weightKg && profile.weightKg > 0 ? profile.weightKg : undefined;
  const bonus = todayWorkouts.reduce((a, w) => a + burned(w, bodyKg), 0);

  if (!loaded || !authChecked) return <div className="splash" aria-busy="true" />;
  if (sb && recovering) return <NewPassword sb={sb} onDone={() => setRecovering(false)} />;
  if (sb && !user) return <AuthScreen sb={sb} />;
  if (sb && user && !firstSync) {
    return <div className="splash" aria-busy="true"><span className="mu">Je gegevens ophalen…</span></div>;
  }
  if (!profile || !validProfile(profile)) {
    return <Onboarding initial={profile} onDone={(p, g) => { saveProfile(p, g); setTab("food"); }} />;
  }

  const go = (t: Tab) => {
    setTab(t);
    window.scrollTo({ top: 0 });
  };
  const inWorkout = tab === "train" && !!active;

  return (
    <div className={`wrap${tab === "food" ? "" : " single"}${inWorkout ? " focus" : ""}`}>
      {!inWorkout && (
        <header>
          <h1>{tab === "food" ? "Lift & Eet" : TAB_LABELS[tab]}</h1>
          {tab === "food" && (
            <div className="mu date">
              {new Date().toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" })}
            </div>
          )}
        </header>
      )}
      <TabBar tab={tab} onTab={go} training={!!active} />

      {active && tab !== "train" && (
        <button className="resume" onClick={() => go("train")}>
          <span className="live-dot" aria-hidden="true" />
          <span><b>{active.title}</b> <span className="mu">· {Math.floor(minutes(active))} min bezig</span></span>
          <span className="resume-go">Hervatten</span>
        </button>
      )}

      <div className={tab === "food" ? "grid" : ""}>
        {tab === "food" && (
          <aside className="side">
            <DaySummary
              entries={entries} goals={goals} bonus={bonus} todayWorkouts={todayWorkouts} active={active}
              day={viewDay} today={today} onDay={(d) => setViewDay(d)}
              water={water[viewDay] ?? 0}
              waterGoal={Math.round(((bodyKg ?? 75) * 35) / 250) * 250}
              onWater={(ml) => { const w = { ...water, [viewDay]: ml }; setWater(w); save({ water: w }); }}
            />
          </aside>
        )}
        <main>
          {tab === "food" && <FoodTab
              entries={entries} days={days} title={`${dayLabel(viewDay, today)} gegeten`} onChange={setDayEntries}
              customFoods={customFoods}
              onCustomFoods={(f) => { setCustomFoods(f); save({ customFoods: f }); }}
              savedMeals={savedMeals} onSavedMeals={(m) => { setSavedMeals(m); save({ savedMeals: m }); }}
              favorites={favorites} onFavorites={(f) => { setFavorites(f); save({ favorites: f }); }}
              previous={days[shiftDay(viewDay, -1)] ?? []} previousLabel={dayLabel(shiftDay(viewDay, -1), today).toLowerCase()}
            />}
          {tab === "train" && (
            <TrainTab
              history={workouts}
              bodyKg={bodyKg}
              summary={summary}
              onCloseSummary={() => setSummary(null)}
              active={active}
              today={today}
              onStart={(title, plan) => updateActive(startWorkout(workouts, title, plan))}
              onChange={updateActive}
              onFinish={finish}
              onDiscard={() => updateActive(null)}
              onMinimize={() => go("food")}
              onDelete={remove}
              routines={routines}
              onRoutines={(r) => { setRoutines(r); save({ routines: r }); }}
              customExercises={customExercises}
              customExerciseInfo={customExerciseInfo}
              onAddCustom={addCustom}
              onEditCustom={editCustom}
              onDeleteCustom={deleteCustom}
            />
          )}
          {tab === "account" && (
            <Account
              name={name} profile={profile} goals={goals} days={days} workouts={workouts}
              onName={(n) => { setName(n); save({ name: n }); }}
              onEditProfile={() => go("prog")}
              onRestore={(d) => { replaceAll(d); apply(d); }}
              onClear={() => { clearAll(); apply(load()); }}
              user={user} syncStatus={syncStatus}
            />
          )}
          {tab === "prog" && <ProgressTab
              days={days} workouts={workouts} goals={goals} profile={profile}
              onGoals={updateGoals} onProfile={saveProfile}
              weights={weights} onWeights={(w) => { setWeights(w); save({ weights: w }); }}
            />}
          {!inWorkout && (
            <p className="note">
              {user ? "Je gegevens worden bewaard in je account." : "Je gegevens staan op dit apparaat."} Productgegevens komen van Open
              Food Facts; calorieën van training zijn een schatting.
            </p>
          )}
        </main>
      </div>
    </div>
  );
}

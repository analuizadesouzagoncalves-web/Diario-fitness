/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AuthView } from './components/AuthView';
import { CalendarView } from './components/CalendarView';
import { CardioView } from './components/CardioView';
import { GardenView } from './components/GardenView';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { DesktopHeader, MobileBottomNav } from './components/Navigation';
import { PdfExportModal } from './components/PdfExportModal';
import { ProfileView } from './components/ProfileView';
import { StrengthView } from './components/StrengthView';
import { getMergedExercises } from './data/exercises';
import {
  AppSection,
  CardioActivity,
  ExerciseDefinition,
  ExerciseOverride,
  MainTab,
  StrengthWorkout,
  UserAccount,
  UserFitnessData,
} from './types/fitness';
import {
  createEmptyFitnessData,
  deleteUserAccount,
  getCurrentUser,
  loadUserData,
  logoutUser,
  saveUserData,
  updateUserAccount,
} from './utils/storage';

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(() => getCurrentUser());
  const [data, setData] = useState<UserFitnessData>(() => {
    const u = getCurrentUser();
    return u ? loadUserData(u.id) : createEmptyFitnessData();
  });
  const [section, setSection] = useState<AppSection>({ view: 'home' });
  const [pdfOpen, setPdfOpen] = useState(false);

  // Sync user data into localStorage whenever it changes
  useEffect(() => {
    if (!user) return;
    saveUserData(user.id, data);
  }, [user, data]);

  const mergedExercises = useMemo(
    () => getMergedExercises(data.customExercises, data.exerciseOverrides),
    [data.customExercises, data.exerciseOverrides]
  );

  const handleAuthenticated = (nextUser: UserAccount) => {
    setUser(nextUser);
    setData(loadUserData(nextUser.id));
    setSection({ view: 'home' });
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setData(createEmptyFitnessData());
    setSection({ view: 'home' });
  };

  const handleDeleteAccount = () => {
    if (!user) return;
    deleteUserAccount(user.id);
    setUser(null);
    setData(createEmptyFitnessData());
    setSection({ view: 'home' });
  };

  const handleUpdateUser = (updated: UserAccount) => {
    updateUserAccount(updated);
    setUser(updated);
  };

  const handleSaveCardio = (activity: CardioActivity) => {
    setData((prev) => ({
      ...prev,
      cardioActivities: [...prev.cardioActivities, activity],
    }));
  };

  const handleDeleteCardio = (id: string) => {
    setData((prev) => ({
      ...prev,
      cardioActivities: prev.cardioActivities.filter((a) => a.id !== id),
    }));
  };

  const handleSaveWorkout = (workout: StrengthWorkout) => {
    setData((prev) => ({
      ...prev,
      strengthWorkouts: [...prev.strengthWorkouts, workout],
    }));
  };

  const handleDeleteWorkout = (id: string) => {
    setData((prev) => ({
      ...prev,
      strengthWorkouts: prev.strengthWorkouts.filter((w) => w.id !== id),
    }));
  };

  const handleAddCustomExercise = (exercise: ExerciseDefinition) => {
    setData((prev) => ({
      ...prev,
      customExercises: [...prev.customExercises, exercise],
    }));
  };

  const handleUpdateExerciseOverride = (
    exerciseId: string,
    patch: ExerciseOverride
  ) => {
    setData((prev) => ({
      ...prev,
      exerciseOverrides: {
        ...prev.exerciseOverrides,
        [exerciseId]: patch,
      },
    }));
  };

  if (!user) {
    return <AuthView onAuthenticated={handleAuthenticated} />;
  }

  const activeTab: MainTab =
    section.view === 'calendar'
      ? 'calendar'
      : section.view === 'history'
      ? 'history'
      : section.view === 'profile'
      ? 'profile'
      : 'home';

  const handleSelectTab = (tab: MainTab) => {
    if (tab === 'home') setSection({ view: 'home' });
    else if (tab === 'calendar') setSection({ view: 'calendar' });
    else if (tab === 'history') setSection({ view: 'history' });
    else setSection({ view: 'profile' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FFFBFD] text-[#3B2D39] flex flex-col">
      <DesktopHeader
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onQuickAction={() => {
          setSection({ view: 'garden' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="flex-1 pb-24 md:pb-12">
        {section.view === 'home' && (
          <HomeView
            user={user}
            onOpenCardio={() => setSection({ view: 'cardio' })}
            onOpenStrength={() => setSection({ view: 'strength' })}
            onOpenGarden={() => setSection({ view: 'garden' })}
          />
        )}

        {section.view === 'cardio' && (
          <CardioView
            activities={data.cardioActivities}
            onSaveActivity={handleSaveCardio}
            onDeleteActivity={handleDeleteCardio}
            onBackHome={() => setSection({ view: 'home' })}
            onOpenGardenDate={(date) =>
              setSection({ view: 'calendar', selectedDate: date })
            }
          />
        )}

        {section.view === 'strength' && (
          <StrengthView
            exercises={mergedExercises}
            overrides={data.exerciseOverrides}
            workouts={data.strengthWorkouts}
            initialSubView={section.initialMode}
            initialExerciseId={section.exerciseId}
            onSaveWorkout={handleSaveWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onAddCustomExercise={handleAddCustomExercise}
            onUpdateExerciseOverride={handleUpdateExerciseOverride}
            onOpenPdfExport={() => setPdfOpen(true)}
            onBackHome={() => setSection({ view: 'home' })}
          />
        )}

        {section.view === 'garden' && (
          <GardenView
            data={data}
            onSelectDateInCalendar={(date) =>
              setSection({ view: 'calendar', selectedDate: date })
            }
            onBackHome={() => setSection({ view: 'home' })}
          />
        )}

        {section.view === 'calendar' && (
          <CalendarView
            data={data}
            initialSelectedDate={section.selectedDate}
          />
        )}

        {section.view === 'history' && (
          <HistoryView
            data={data}
            onOpenPdfExport={() => setPdfOpen(true)}
          />
        )}

        {section.view === 'profile' && (
          <ProfileView
            user={user}
            data={data}
            onUpdateUser={handleUpdateUser}
            onImportData={(next) => setData(next)}
            onOpenPdfExport={() => setPdfOpen(true)}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
      </main>

      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      <PdfExportModal
        open={pdfOpen}
        onClose={() => setPdfOpen(false)}
        user={user}
        workouts={data.strengthWorkouts}
      />
    </div>
  );
}

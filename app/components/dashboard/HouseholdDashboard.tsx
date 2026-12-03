import { randomUUID } from '../../utils/randomUUID';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { demoResident, demoResidentHousehold } from '../../data/demoAccount';
import RoomieCheckInScreen from '../../pages/resident/RoomieCheckInScreen';
import { getPetMood } from '../../data/roomiePetMood';
import AchievementsScreen from '../../pages/resident/AchievementsScreen';
import DashboardStatCard from './DashboardStatCard';
import Icon from './DashboardIcon';
import DashboardHeader from './DashboardHeader';
import DashboardNavigation from './DashboardNavigation';
import HouseholdProgressCard from './HouseholdProgressCard';
import { getPersonalChorePoints, hasUnlockedLeafHat, LEAF_HAT_POINTS, POINTS_PER_CHORE } from '../../data/choreRewards';
import { countCompletedChores } from '../../data/householdTree';
import RoomieWelcome from './RoomieWelcome';
import LeafHatUnlockModal from './LeafHatUnlockModal';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import RoomieCustomizationScreen from '../../pages/resident/RoomieCustomizationScreen';
import { styles } from '../../styles/ResidentDashboard.styles';
import RoomiePet from '../RoomiePet';
import { RoomiePetContext } from '../RoomiePetContext';
import type { ResidentUser } from '../../data/demoAccount';
import { useResidentData } from '../../hooks/useResidentData';
import { useSharedChores } from '../../hooks/useSharedChores';
import DatabaseRequests from './DatabaseRequests';
import ChoresScreen from '../../pages/resident/ChoresScreen';
import ExpensesScreen from '../../pages/resident/ExpensesScreen';
import { useHouseholdLedger } from '../../hooks/useHouseholdLedger';
import { memberId, monthKey, residentExpenses } from '../../features/settlement/ledger';
import CalendarScreen from '../../pages/resident/CalendarScreen';
import ProfileScreen from '../../pages/resident/ProfileScreen';
import NotificationsScreen from '../../pages/resident/NotificationsScreen';
import MaintenanceScreen from '../../pages/resident/MaintenanceScreen';
import ContactRAScreen from '../../pages/resident/ContactRAScreen';
import SupportHistoryScreen from '../../pages/resident/SupportHistoryScreen';
import { formatAnnouncementTimestamp, loadAnnouncements } from '../../data/householdAnnouncements';
import { presentationAnnouncementTimestamp, presentationHousehold, presentationLedgerName } from '../../data/presentationDemo';
import './quick-add.css';

function localDate(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function displayDate(value: string) {
  return new Date(value + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export type HouseholdDashboardProps = { user: ResidentUser; onSignOut: () => void };

export default function HouseholdDashboard({ user, onSignOut }: HouseholdDashboardProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();
  const hasRoomiePet = user.role === 'resident';
  const { data: localData, setData, storageError, storageReady } = useResidentData(user.email, user.name);
  const [activeTab, setActiveTab] = useState('Home');
  const [maintenanceCategory, setMaintenanceCategory] = useState('Plumbing');
  const [raCategory, setRACategory] = useState('General support');
  const [announcements] = useState(loadAnnouncements);
  const databaseDemo = user.demoHouseholdId !== undefined;
  const shared = useSharedChores(user.email, user.demoHouseholdId, activeTab);
  const baseData = databaseDemo ? { ...localData, chores: shared.snapshot?.chores ?? [] } : localData;
  const raAnnouncement = baseData.raAnnouncement;
  const assignedHousehold = databaseDemo
    ? { name: 'Demo household ' + user.demoHouseholdId, roommates: shared.snapshot?.roommates ?? [] }
    : user.presentationDemo ? presentationHousehold
    : user.email.toLowerCase() === demoResident.email ? demoResidentHousehold : undefined;
  // The shared household expense ledger: roommates are identified by name so that every members' view lines up.
  const me = memberId(user.name);
  const expenseRoster = [{ id: me, name: localData.name.trim() || user.name }, ...(assignedHousehold?.roommates ?? []).map(roommate => ({ id: memberId(roommate.name), name: roommate.name }))];
  const household = useHouseholdLedger(user.presentationDemo ? presentationLedgerName : assignedHousehold?.name || localData.household || 'personal ' + user.email, expenseRoster);
  const data = {
    ...baseData,
    raAnnouncement: user.presentationDemo && raAnnouncement
      ? { ...raAnnouncement, timestamp: presentationAnnouncementTimestamp(new Date(raAnnouncement.timestamp)) }
      : raAnnouncement,
    expenses: residentExpenses(household.ledger, me, monthKey(localDate(new Date()))),
  };
  const [updatesOpen, setUpdatesOpen] = useState(true);
  const [setupProfile, setSetupProfile] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddTarget, setQuickAddTarget] = useState<'Chores' | 'Expenses' | 'Calendar' | null>(null);
  const pageScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const navigationTab = (activeTab === 'Notifications' || activeTab === 'Achievements' || activeTab === 'PetCheckIn') ? 'Home' : (activeTab === 'Maintenance' || activeTab === 'ContactRA' || activeTab === 'CustomizePet' || activeTab === 'MaintenanceHistory' || activeTab === 'RAHistory') ? 'Profile' : activeTab;
  useEffect(() => {
    setQuickAddOpen(false);
    pageScroll.current?.scrollTo({ y: 0, animated: false });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }, [activeTab, quickAddTarget === 'Calendar']);
  const [now, setNow] = useState(() => new Date());
  const [panel, setPanel] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  const today = localDate(now);
  const householdPoints = countCompletedChores(data.chores) * POINTS_PER_CHORE;
  const personalPoints = getPersonalChorePoints(data, databaseDemo);
  const leafHatUnlock = localData.leafHatUnlock;
  const alreadyUnlockedLeafHat = hasUnlockedLeafHat(localData);
  useEffect(() => {
    if (!hasRoomiePet || !storageReady || leafHatUnlock || (!alreadyUnlockedLeafHat && personalPoints < LEAF_HAT_POINTS)) return;
    setData(previous => {
      if (previous.leafHatUnlock) return previous;
      return { ...previous, leafHatUnlock: hasUnlockedLeafHat(previous) ? 'seen' : 'pending' };
    });
  }, [alreadyUnlockedLeafHat, hasRoomiePet, leafHatUnlock, personalPoints, setData, storageReady]);
  const todayCount = data.chores.filter(chore => !chore.completed && chore.due === today).length;
  const overdueCount = data.chores.filter(chore => !chore.completed && chore.due < today).length;
  const unpaidExpenses = data.expenses.filter(expense => !expense.settled);
  const totalCents = unpaidExpenses.reduce((total, expense) => total + Math.round(expense.amount * 100), 0);
  const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = (data.name.trim() || user.name.trim()).split(/\s+/)[0];
  const petMood = getPetMood(data, now);
  const householdName = data.household || assignedHousehold?.name || '';
  const status = !data.chores.some(chore => !chore.completed && chore.due <= today) && unpaidExpenses.length ? 'Your household has expenses to review.' : '';
  const needsAttention = data.pet && (!data.pet.lastAttention || now.getTime() - new Date(data.pet.lastAttention).getTime() >= 86400000);
  const upcoming = [
    ...data.chores.filter(chore => !chore.completed).map(chore => ({ ...chore, date: chore.due, kind: 'chore' as const })),
    ...data.events.filter(event => event.date >= today).map(event => ({ ...event, kind: 'event' as const })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const comingUp = (user.presentationDemo ? upcoming.filter(item => item.date >= today) : upcoming).slice(0, 3);

  function openPanel(next: string) {
    if (next === 'Pet' && !hasRoomiePet) return;
    if (next === 'Notifications') { setActiveTab('Notifications'); return; }
    if (next === 'Chores' || next === 'Expenses' || next === 'Calendar' || next === 'Profile') { setActiveTab(next); return; }
    setTitle(next === 'Household' ? data.household : next === 'Profile' ? data.name : next === 'Pet' ? data.pet?.name || '' : '');
    setDate(today);
    setAmount('');
    setError('');
    setPanel(next);
  }

  async function save() {
    if (!title.trim()) { setError('Enter a name or title.'); return; }
    if (['Split expense', 'Add event'].includes(panel || '')) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(new Date(date + 'T12:00:00').getTime()) || localDate(new Date(date + 'T12:00:00')) !== date) {
        setError('Enter a valid date in YYYY-MM-DD format.'); return;
      }
    }
    const numericAmount = Number(amount);
    if (panel === 'Split expense' && (!/^\d+(\.\d{1,2})?$/.test(amount) || !Number.isFinite(numericAmount) || numericAmount <= 0)) {
      setError('Enter your share as a positive amount with up to two decimal places.'); return;
    }
    const id = randomUUID();
    if (databaseDemo && panel === 'Add chore') {
      if (await shared.add([{ id, title: title.trim(), due: date, completed: false }])) setPanel(null);
      return;
    }
    setData(previous => {
      if (panel === 'Profile') return { ...previous, name: title.trim() };
      if (panel === 'Pet') return { ...previous, pet: { ...previous.pet, name: title.trim(), lastAttention: previous.pet?.lastAttention || null } };
      if (panel === 'Split expense') return { ...previous, expenses: [...previous.expenses, { id, title: title.trim(), due: date, amount: numericAmount }] };
      if (panel === 'Add event') return { ...previous, events: [...previous.events, { id, title: title.trim(), date }] };
      return previous;
    });
    setPanel(null);
  }

  function toggleChore(id: string, completeOnly = false) {
    if (databaseDemo) {
      const chore = data.chores.find(item => item.id === id);
      if (chore && (!completeOnly || !chore.completed)) void shared.complete(chore);
      return;
    }
    setData(previous => ({ ...previous, chores: previous.chores.map(chore => chore.id === id ? { ...chore, completed: completeOnly || !chore.completed } : chore) }));
  }

  const isForm = ['Profile', 'Pet', 'Split expense', 'Add event'].includes(panel || '');
  const datedForm = ['Split expense', 'Add event'].includes(panel || '');
  const quickAddOptions = ([
    ['Chores', 'Add chore', 'chores'],
    ['Expenses', 'Add expense', 'expenses'],
    ['Calendar', 'Add event', 'calendar'],
  ] as const).map(([tab, label, action], index) => {
    const option = (
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { setQuickAddTarget(tab); setActiveTab(tab); setQuickAddOpen(false); }} style={({ pressed }) => [styles.quickAddOption, pressed && styles.pressed]}>
        <View style={styles.quickAddOptionContent}>
          <RoomiePet action={action} color={data.pet?.color} mood={petMood} size={72} />
        </View>
      </Pressable>
    );
    if (Platform.OS === 'web') return <div key={tab} className="quick-add-option">{option}</div>;
    // Equal 45-degree steps on a 144px radius around the add button's center.
    const positions = [{ right: -12, bottom: 132 }, { right: 90, bottom: 90 }, { right: 132, bottom: -12 }];
    return <View key={tab} pointerEvents={quickAddOpen ? 'auto' : 'none'} style={[styles.quickAddOptionWrapper, positions[index], !quickAddOpen && styles.quickAddOptionHidden]}>{option}</View>;
  });

  const hasQuickAddMenu = activeTab === 'Home' || activeTab === 'Profile';
  const quickAddLabel = activeTab === 'Chores' ? 'Add chore'
    : activeTab === 'Expenses' ? 'Add expense'
    : activeTab === 'Calendar' && quickAddTarget !== 'Calendar' ? 'Add event'
    : hasQuickAddMenu ? (quickAddOpen ? 'Close quick add menu' : 'Add')
    : null;
  const quickAddButton = quickAddLabel && (
    <Pressable accessibilityRole="button" accessibilityLabel={quickAddLabel} accessibilityState={hasQuickAddMenu ? { expanded: quickAddOpen } : undefined} onPress={handleQuickAdd} style={({ pressed }) => [styles.quickAddButton, pressed && styles.pressed]}>
      <Icon name="add" color="#FFFFFF" size={25} />
    </Pressable>
  );

  const residentHeader = <DashboardHeader pageTitle={activeTab === 'Profile' ? 'Profile' : undefined} notificationsActive={activeTab === 'Notifications'} household={householdName} pet={data.pet} mood={petMood} onHousehold={() => openPanel('Household')} onNotifications={() => openPanel('Notifications')} onPet={() => { setQuickAddOpen(false); setQuickAddTarget(null); setActiveTab('CustomizePet'); }} />;
  function renderResidentPage(content: ReactNode) {
    return <ScrollView ref={pageScroll} style={styles.pageScroll} contentContainerStyle={[styles.page, activeTab === 'Calendar' && styles.calendarPage, !!quickAddLabel && styles.pageWithQuickAdd]} showsVerticalScrollIndicator={false}>
      {residentHeader}
      {content}
    </ScrollView>;
  }

  function handleQuickAdd() {
    if (activeTab === 'Chores' || activeTab === 'Expenses' || activeTab === 'Calendar') {
      setQuickAddTarget(activeTab);
      return;
    }
    setQuickAddOpen(open => !open);
  }

  return (
    <RoomiePetContext.Provider value={data.pet}>
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      {hasRoomiePet && updatesOpen && storageReady && household.storageReady && (
        <RoomieWelcome data={data} setData={setData} onFinish={() => setUpdatesOpen(false)} replayAnnouncement={user.presentationDemo} />
      )}
      {hasRoomiePet && !updatesOpen && !panel && leafHatUnlock === 'pending' && (
        <LeafHatUnlockModal onDismiss={() => setData(previous => ({ ...previous, leafHatUnlock: 'seen' }))} />
      )}
      <View style={styles.shell}>
        {databaseDemo && shared.error && <Text accessibilityRole="alert">{shared.error}</Text>}
        {activeTab === 'CustomizePet' && hasRoomiePet ? (
          <RoomieCustomizationScreen mood={petMood} sharedChores={databaseDemo} data={data} setData={setData} storageError={storageError} header={residentHeader} onBack={() => setActiveTab('Profile')} />
        ) : activeTab === 'Chores' ? (
          <ChoresScreen shared={databaseDemo ? shared : undefined} assignedHousehold={assignedHousehold} data={data} setData={setData} storageError={storageError} onPet={hasRoomiePet ? () => setActiveTab('CustomizePet') : undefined} autoOpenAdd={quickAddTarget === 'Chores'} onAddOpened={() => setQuickAddTarget(null)} renderPage={renderResidentPage} />
        ) : activeTab === 'Calendar' ? (
          <CalendarScreen
            data={data}
            setData={setData}
            mood={petMood}
            storageError={storageError}
            editing={quickAddTarget === 'Calendar'}
            onCancel={() => setQuickAddTarget(null)}
            roommates={assignedHousehold?.roommates}
            onOpenSection={setActiveTab}
            renderPage={renderResidentPage}
          />
        ) : (
          <ScrollView ref={pageScroll} style={styles.pageScroll} contentContainerStyle={[styles.page, !!quickAddLabel && styles.pageWithQuickAdd]} showsVerticalScrollIndicator={false}>
            {residentHeader}
            {activeTab === 'PetCheckIn' ? <RoomieCheckInScreen sharedChores={databaseDemo} onCompleteChore={id => toggleChore(id, true)} data={data} setData={setData} now={now} storageError={storageError} onBack={() => setActiveTab('Home')} onExpenses={() => setActiveTab('Expenses')} /> : activeTab === 'Achievements' ? <AchievementsScreen sharedChores={databaseDemo} data={data} now={now} onBack={() => setActiveTab('Home')} /> : activeTab === 'Notifications' ? <NotificationsScreen data={data} setData={setData} mood={petMood} storageError={storageError} onBack={() => setActiveTab('Home')} /> : activeTab === 'MaintenanceHistory' ? <SupportHistoryScreen key="maintenance-history" data={data} setData={setData} storageError={storageError} kind="maintenance" onBack={() => setActiveTab('Profile')} /> : activeTab === 'RAHistory' ? <SupportHistoryScreen key="ra-history" data={data} setData={setData} storageError={storageError} kind="ra" onBack={() => setActiveTab('Profile')} /> : activeTab === 'ContactRA' ? (databaseDemo ? <DatabaseRequests user={user} type="RA Concern" onBack={() => setActiveTab('Profile')} /> : <ContactRAScreen initialCategory={raCategory} data={data} setData={setData} storageError={storageError} onBack={() => setActiveTab('Profile')} />) : activeTab === 'Maintenance' ? (databaseDemo ? <DatabaseRequests user={user} type="Maintenance" onBack={() => setActiveTab('Profile')} /> : <MaintenanceScreen initialCategory={maintenanceCategory} data={data} setData={setData} storageError={storageError} onBack={() => setActiveTab('Profile')} />) : activeTab === 'Expenses' ? <ExpensesScreen ledger={household.ledger} update={household.update} me={me} mood={petMood} petColor={data.pet?.color} storageError={household.storageError || storageError} autoOpenAdd={quickAddTarget === 'Expenses'} onAddOpened={() => setQuickAddTarget(null)} /> : activeTab === 'Profile' ? <ProfileScreen initialEditing={setupProfile} onSignOut={onSignOut} user={user} data={data} setData={setData} storageError={storageError} onMaintenance={category => { setMaintenanceCategory(category); setActiveTab('Maintenance'); }} onContactRA={category => { setRACategory(category); setActiveTab('ContactRA'); }} onMaintenanceHistory={() => setActiveTab('MaintenanceHistory')} onRAHistory={() => setActiveTab('RAHistory')} /> : <>
              <Text accessibilityRole="header" numberOfLines={2} style={styles.greeting}>{firstName ? `${greeting}, ${firstName}!` : greeting}</Text>
              {!!storageError && <Text accessibilityRole="alert" style={styles.formError}>{storageError}</Text>}
              {!!status && <Text style={styles.dashboardStatus}>{status}</Text>}
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Announcements</Text>
              </View>
              <View style={styles.upcoming}>
                {data.raAnnouncement && <View style={styles.event}>
                  <View style={styles.eventCopy}>
                    <View style={announcementStyles.header}>
                      <Text style={styles.eventTitle}>{data.raAnnouncement.author}</Text>
                      <Text style={styles.eventDetail}>{formatAnnouncementTimestamp(data.raAnnouncement.timestamp, now)}</Text>
                    </View>
                    <Text style={styles.eventDetail}>{data.raAnnouncement.message}</Text>
                  </View>
                </View>}
                {announcements.length ? announcements.map(announcement => (
                  <View key={announcement.id} style={styles.event}>
                    <View style={styles.eventCopy}>
                      <Text style={styles.eventTitle}>{announcement.title}</Text>
                      <Text style={styles.eventDetail}>{announcement.message}</Text>
                    </View>
                  </View>
                 )) : !data.raAnnouncement && (
                   <Text style={styles.emptyText}>No announcements right now.</Text>
                 )}
              </View>
              {!householdName && <Pressable accessibilityRole="button" onPress={() => { setSetupProfile(true); setActiveTab('Profile'); }} style={styles.setupCard}><Text style={styles.cardTitle}>Set up your household</Text><Text style={styles.statCaption}>Add a household name in your profile</Text></Pressable>}
              <HouseholdProgressCard points={householdPoints} />
              <View style={styles.stats}>
                <DashboardStatCard action="chores" color={data.pet?.color} mood={petMood} value={String(todayCount)} label="Chores due" status={overdueCount ? `${overdueCount} overdue` : todayCount ? `${todayCount} due today` : 'All caught up'} onPress={() => openPanel('Chores')} style={styles.choreStat} />
                <DashboardStatCard action="expenses" color={data.pet?.color} mood={petMood} value={currency.format(totalCents / 100)} label="You owe" status={unpaidExpenses.length ? `${unpaidExpenses.length} unpaid ${unpaidExpenses.length === 1 ? 'expense' : 'expenses'}` : 'All settled'} onPress={() => openPanel('Expenses')} style={styles.expenseStat} />
              </View>
              <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Coming up</Text></View>
              {!comingUp.length ? <Pressable accessibilityRole="button" accessibilityLabel="Add a chore or event" onPress={() => setPanel('Add chore or event')} style={({ pressed }) => [styles.upcoming, styles.emptyUpcoming, pressed && styles.pressed]}><RoomiePet action="calendar" color={data.pet?.color} mood={petMood} size={36} /><Text style={styles.emptyAction}>Add a chore or event</Text><Text accessible={false} style={styles.chevron}>{'\u203A'}</Text></Pressable> : <View style={styles.upcoming}>
                {comingUp.map(item => <Pressable key={item.id} accessibilityRole={item.kind === 'chore' ? 'checkbox' : 'button'} accessibilityState={item.kind === 'chore' ? { checked: false } : undefined} accessibilityLabel={`${item.title}, ${displayDate(item.date)}`} onPress={() => item.kind === 'chore' ? toggleChore(item.id) : openPanel('Calendar')} style={({ pressed }) => [styles.event, pressed && styles.pressed]}><RoomiePet action={item.kind === 'chore' ? 'chores' : 'calendar'} color={data.pet?.color} mood={petMood} size={36} /><View style={styles.eventCopy}><Text numberOfLines={2} style={styles.eventTitle}>{item.title}</Text><Text style={styles.eventDetail}>{displayDate(item.date)}</Text></View>{item.kind === 'chore' ? <View style={styles.checkbox} /> : <Text style={styles.chevron}>{'\u203A'}</Text>}</Pressable>)}
              </View>}
            </>}
          </ScrollView>
        )}
        {quickAddButton && <View pointerEvents="box-none" style={[styles.quickAddContainer, { bottom: 72 + bottomInset }]}>
          {hasQuickAddMenu && (Platform.OS === 'web' ? (
            <div className={`quick-add-menu${quickAddOpen ? ' is-open' : ''}`}>
              <View pointerEvents={quickAddOpen ? 'auto' : 'none'} accessibilityElementsHidden={!quickAddOpen} style={styles.quickAddMenu}>{quickAddOptions}</View>
            </div>
          ) : (
            <View pointerEvents={quickAddOpen ? 'auto' : 'none'} accessibilityElementsHidden={!quickAddOpen} style={[styles.quickAddMenu, !quickAddOpen && styles.quickAddMenuHidden]}>{quickAddOptions}</View>
          ))}
          {Platform.OS === 'web' ? (
            <div className={`quick-add-button${hasQuickAddMenu && quickAddOpen ? ' is-open' : ''}`}>
              {quickAddButton}
            </div>
          ) : (
            <View style={styles.quickAddButtonWrapper}>
              {quickAddButton}
            </View>
          )}
        </View>}
        <DashboardNavigation activeTab={navigationTab} onNavigate={tab => { setQuickAddOpen(false); setQuickAddTarget(null); setSetupProfile(false); setActiveTab(tab); }} />
      </View>
      <Modal visible={panel === 'Household'} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
        <View style={styles.sheetBackdrop}>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss household notice" onPress={() => setPanel(null)} style={styles.sheetDismiss} />
          <View style={styles.householdSheet}>
            <View style={styles.sheetHandle} />
            <Text accessibilityRole="header" style={styles.sectionTitle}>Your household</Text>
            <Text style={styles.modalText}>You cannot change your household. Contact your property management if you believe this is an issue.</Text>
            <Pressable accessibilityRole="button" onPress={() => setPanel(null)} style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}><Text style={styles.linkText}>Got it</Text></Pressable>
          </View>
        </View>
      </Modal>
      <Modal visible={panel !== null && panel !== 'Household'} transparent animationType="fade" onRequestClose={() => setPanel(null)}>
        <View style={styles.modalBackdrop}><ScrollView showsVerticalScrollIndicator={false} style={styles.modalScroll} contentContainerStyle={styles.modalCard} keyboardShouldPersistTaps="handled">
          <Text accessibilityRole="header" style={styles.sectionTitle}>{panel}</Text>
          {isForm && <>
            <Text style={styles.formLabel}>{panel === 'Profile' ? 'Your name' : panel === 'Household' ? 'Household name' : panel === 'Pet' ? 'Pet name' : 'Title'}</Text>
            <TextInput accessibilityLabel={panel === 'Profile' ? 'Your name' : panel === 'Household' ? 'Household name' : panel === 'Pet' ? 'Pet name' : 'Title'} value={title} onChangeText={setTitle} style={styles.formInput} />
            {datedForm && <><Text style={styles.formLabel}>Date (YYYY-MM-DD)</Text><TextInput accessibilityLabel="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} style={styles.formInput} /></>}
            {panel === 'Split expense' && <><Text style={styles.formLabel}>Your share (USD)</Text><TextInput accessibilityLabel="Your share (USD)" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} style={styles.formInput} /></>}
            {!!error && <Text accessibilityRole="alert" style={styles.formError}>{error}</Text>}
            <Pressable accessibilityRole="button" onPress={save} style={({ pressed }) => [styles.modalButton, pressed && styles.pressed]}><Text style={styles.linkText}>Save</Text></Pressable>
            {panel === 'Pet' && data.pet && <Pressable accessibilityRole="button" onPress={() => setData(previous => ({ ...previous, pet: previous.pet ? { ...previous.pet, lastAttention: new Date().toISOString() } : null }))} style={styles.modalButton}><Text style={styles.linkText}>{needsAttention ? 'Give attention' : 'Feeling happy'}</Text></Pressable>}
          </>}
          {panel === 'Add chore or event' && <><Pressable accessibilityRole="button" onPress={() => { setPanel(null); setQuickAddTarget('Chores'); setActiveTab('Chores'); }} style={styles.modalButton}><Text style={styles.linkText}>Add chore</Text></Pressable><Pressable accessibilityRole="button" onPress={() => { setPanel(null); setQuickAddTarget('Calendar'); setActiveTab('Calendar'); }} style={styles.modalButton}><Text style={styles.linkText}>Add event</Text></Pressable></>}
          {panel === 'Chores' && <>{!data.chores.length && <Text style={styles.emptyText}>No chores yet.</Text>}{data.chores.map(chore => <Pressable key={chore.id} accessibilityRole="checkbox" accessibilityState={{ checked: chore.completed }} onPress={() => toggleChore(chore.id)} style={styles.listRow}><Text style={[styles.eventTitle, chore.completed && styles.completed]}>{chore.title}</Text><Text style={styles.eventDetail}>{displayDate(chore.due)} ? {chore.completed ? 'Completed' : 'Not completed'}</Text></Pressable>)}<Pressable accessibilityRole="button" onPress={() => { setPanel(null); setQuickAddTarget('Chores'); setActiveTab('Chores'); }} style={styles.modalButton}><Text style={styles.linkText}>Add chore</Text></Pressable></>}
          {panel === 'Expenses' && <>{!data.expenses.length && <Text style={styles.emptyText}>No outstanding expenses.</Text>}{data.expenses.map(expense => <View key={expense.id} style={styles.listRow}><Text style={styles.eventTitle}>{expense.title} ? {currency.format(expense.amount)}</Text><Text style={styles.eventDetail}>Due {displayDate(expense.due)}</Text><Pressable accessibilityRole="button" accessibilityLabel={'Mark ' + expense.title + ' paid'} onPress={() => setData(previous => ({ ...previous, expenses: previous.expenses.filter(item => item.id !== expense.id) }))} style={styles.modalButton}><Text style={styles.linkText}>Mark paid</Text></Pressable></View>)}<Pressable accessibilityRole="button" onPress={() => openPanel('Split expense')} style={styles.modalButton}><Text style={styles.linkText}>Add your expense share</Text></Pressable></>}
          {panel === 'Calendar' && <>{[...upcoming, ...unpaidExpenses.map(expense => ({ id: expense.id, title: expense.title + ' ? ' + currency.format(expense.amount), date: expense.due }))].sort((a, b) => a.date.localeCompare(b.date)).map(item => <View key={item.id} style={styles.listRow}><Text style={styles.eventTitle}>{item.title}</Text><Text style={styles.eventDetail}>{displayDate(item.date)}</Text></View>)}{!upcoming.length && !unpaidExpenses.length && <Text style={styles.emptyText}>No scheduled items yet.</Text>}<Pressable accessibilityRole="button" onPress={() => openPanel('Add event')} style={styles.modalButton}><Text style={styles.linkText}>Add event</Text></Pressable></>}
          <Pressable accessibilityRole="button" onPress={() => setPanel(null)} style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}><Text style={styles.linkText}>Close</Text></Pressable>
        </ScrollView></View>
      </Modal>
    </SafeAreaView>
    </RoomiePetContext.Provider>
  );
}

const announcementStyles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
});

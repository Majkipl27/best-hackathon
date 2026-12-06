/**
 * All UI texts, plain Polish (PROJECT.md §12 brand voice: warm, short
 * sentences, neutral forms). Backend never sends display text except AI
 * output; notifications arrive as { kind, params } and are rendered here.
 *
 * Rules for writers: no jargon, no English, one idea per sentence, avoid
 * gendered past tense where a neutral form exists. Texts that are read aloud
 * (voice mode) must make sense without the screen.
 */
import type {
  AgeRange,
  AnnouncementStatus,
  ConnectionStatus,
  FontScale,
  HelpMode,
  NotificationKind,
  Preset,
  SuggestFrequency,
  Theme,
  Urgency,
} from "@/lib/types";
import { formatDistance, formatWhen } from "./format";

/** How the senior is addressed (lib/ai/address.ts addressStyle): „Pani …”, „Pan …”, first name, unknown. */
type AddressStyle = "pani" | "pan" | "ty" | "unknown";

type Params = Record<string, string | number>;
const when = (p: Params, now?: Date) =>
  typeof p.startsAt === "string" ? formatWhen(p.startsAt, now) : "";
const s = (p: Params, key: string, fallback = "") => {
  const v = p[key];
  return v === undefined || v === null || v === "" ? fallback : String(v);
};

export const pl = {
  app: {
    name: "Pomożesz?",
    tagline: "Sąsiedzka pomoc dla seniorów",
    pitch:
      "Nie musisz wiedzieć, o co poprosić. Wystarczy porozmawiać — znajdziemy sąsiada, który chętnie pomoże.",
  },

  /** Offline fallback page served by the service worker (app/offline). */
  offline: {
    title: "Brak internetu",
    body: "Gdy połączenie wróci, aplikacja sama się odświeży.",
    retry: "Spróbuj teraz",
  },

  common: {
    skipToContent: "Przejdź do treści",
    back: "Wróć",
    next: "Dalej",
    cancel: "Anuluj",
    close: "Zamknij",
    save: "Zapisz",
    saved: "Zapisano",
    sent: "Wysłano",
    edit: "Zmień",
    done: "Gotowe",
    yes: "Tak",
    no: "Nie",
    noThanks: "Nie, dziękuję",
    undo: "Cofnij",
    retry: "Spróbuj jeszcze raz",
    loading: "Wczytuję…",
    more: "Więcej",
    help: "Pomoc",
    reportProblem: "Zgłoś problem",
    helpAndReport: "Pomoc / Zgłoś problem",
    required: "To pole jest potrzebne.",
    optional: "(nieobowiązkowe)",
    km: formatDistance,
  },

  states: {
    loading: "Chwileczkę, wczytuję…",
    errorTitle: "Coś poszło nie tak",
    errorBody: "Przepraszamy. Może brakuje internetu. Spróbujmy jeszcze raz za chwilę.",
    offline: "Brak internetu. Spróbujemy ponownie, gdy wróci.",
    emptyTitle: "Na razie nic tu nie ma",
  },

  nav: {
    label: "Główne menu",
    labelPreview: "Główne menu (podgląd)",
    home: "Start",
    announcements: "Ogłoszenia",
    events: "Wydarzenia",
    messages: "Rozmowy",
    profile: "Profil",
    // Prosty home tiles (§12.2)
    tileTalk: "Porozmawiajmy",
    tileTalkHint: "Opowiedz o swoim dniu",
    tileEvents: "Wydarzenia",
    tileEventsHint: "Spotkania w okolicy",
    tileMine: "Moje sprawy",
    tileMineHint: "Ogłoszenia i rozmowy",
    // Notifications bell in the page header (UI refresh)
    bell: "Powiadomienia",
    /** Read after the bell's number: „Powiadomienia 3 nowe”, „Powiadomienia nic nowego”. */
    bellCount: (n: number) =>
      n === 0
        ? "nic nowego"
        : n === 1 || (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14))
          ? "nowe"
          : "nowych",
    bellEmpty: "Nie ma nic nowego. Tu zobaczysz odpowiedzi, przypomnienia i zaproszenia.",
    /** Screen-reader text after a nav label with unread notifications. */
    unread: (n: number) =>
      n === 1
        ? ", 1 nowe powiadomienie"
        : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
          ? `, ${n} nowe powiadomienia`
          : `, ${n} nowych powiadomień`,
  },

  display: {
    title: "Wygląd",
    biggerText: "Większe litery",
    biggerTextShort: "Aa",
    presetLabel: "Widok",
    presets: {
      mlody: { name: "Młody", hint: "Zwarty, więcej na ekranie" },
      standard: { name: "Standard", hint: "Zrównoważony" },
      prosty: { name: "Prosty", hint: "Duże przyciski, jedna rzecz naraz" },
    } satisfies Record<Preset, { name: string; hint: string }>,
    themeLabel: "Kolory",
    themes: {
      light: "Jasne",
      dark: "Ciemne",
      contrast: "Wysoki kontrast",
    } satisfies Record<Theme, string>,
    fontLabel: "Wielkość liter",
    fonts: { 1: "A", 2: "A+", 3: "A++" } satisfies Record<FontScale, string>,
    fontNames: { 1: "Zwykłe", 2: "Większe", 3: "Największe" } satisfies Record<FontScale, string>,
    voiceLabel: "Tryb głosowy",
    voiceHint: "Aplikacja czyta na głos, a Ty możesz mówić zamiast pisać.",
    changeLater: "Możesz to zmienić w każdej chwili w Profilu.",
  },

  voice: {
    speak: "Mów",
    listening: "Słucham…",
    stop: "Zakończ mówienie",
    repeat: "Powtórz",
    mute: "Wycisz",
    unmute: "Włącz głos",
    readAloud: "Przeczytaj na głos",
    transcriptLabel: "Odpowiedź",
    transcriptHint: "Tekst można poprawić przed wysłaniem.",
    notSupported: "Ta przeglądarka nie rozpoznaje mowy. Odpowiedź można wpisać w polu poniżej.",
    micDenied:
      "Brak dostępu do mikrofonu. Proszę wpisać odpowiedź albo zezwolić na mikrofon w przeglądarce.",
    didNotHear: "Nie słychać odpowiedzi. Proszę spróbować jeszcze raz albo ją wpisać.",
    network: "Rozpoznawanie mowy teraz nie działa. Odpowiedź można wpisać w polu.",
    micFor: (field: string) => `Mów: ${field}`,
  },

  auth: {
    welcomeTitle: "Dzień dobry!",
    welcomeBody: "Tu sąsiedzi pomagają sobie nawzajem.",
    iNeedHelp: "Potrzebuję pomocy",
    iWantToHelp: "Chcę pomagać",
    phoneTitle: "Podaj numer telefonu",
    phoneLabel: "Numer telefonu",
    phoneHint: "Wyślemy SMS z kodem. Nie potrzebujesz hasła ani e-maila.",
    phoneInvalid: "To nie wygląda na numer telefonu. Wpisz 9 cyfr, np. 600 100 200.",
    sendCode: "Wyślij kod",
    codeTitle: "Wpisz kod z SMS-a",
    codeLabel: "Kod z SMS-a",
    codeHint: (phone: string) => `Wysłaliśmy go na numer ${phone}. Nie ma pośpiechu.`,
    codeDemo: "W wersji pokazowej kod to 000000.",
    codeInvalid: "Ten kod się nie zgadza. Sprawdź SMS i wpisz go jeszcze raz.",
    resend: "Wyślij kod ponownie",
    changeNumber: "Zmień numer",
    confirm: "Potwierdź",
    signInTitle: "Zaloguj się numerem telefonu",
    haveAccount: "Masz już konto?",
    signIn: "Zaloguj się",
    codeSent: "Wysłaliśmy kod SMS-em.",
    codeResent: "Wysłaliśmy nowy kod.",
    codeLength: "Kod ma 6 cyfr. Wpisz wszystkie.",
    phoneMissing: "Wpisz numer telefonu, np. 600 100 200.",
    networkError: "Brak połączenia z internetem. Sprawdź je i spróbuj za chwilę.",
    genericError: "Coś poszło nie tak. Spróbuj jeszcze raz.",
    tooManyTries: "Za dużo prób. Odczekaj chwilę i spróbuj ponownie.",
    logout: "Wyloguj się",
  },

  onboarding: {
    ageTitle: "Ile masz lat?",
    ageHint: "Dopasujemy wygląd aplikacji. Zapisujemy tylko przedział, nie wiek.",
    ageRanges: { "18-34": "18–34", "35-64": "35–64", "65+": "65 i więcej" } satisfies Record<
      AgeRange,
      string
    >,
    simplerTitle: "Chcesz prostszy widok?",
    simplerBody:
      "Większe litery i przyciski, jedna rzecz na ekranie. Wybierz, który Ci bardziej pasuje.",
    chooseThis: "Wybieram ten",
    nameTitle: "Jak masz na imię?",
    nameLabel: "Imię",
    nameHint: "Tylko imię. Zobaczą je osoby, z którymi się umówisz.",
    districtTitle: "Gdzie mieszkasz?",
    districtLabel: "Dzielnica",
    districtHint: "Tylko dzielnica, nie adres. Dzięki temu znajdziemy kogoś blisko.",
    finish: "Zaczynamy",
    step: (n: number, total: number) => `Krok ${n} z ${total}`,
    ageRequired: "Wybierz jeden z przedziałów.",
    nameRequired: "Wpisz swoje imię, np. Halina.",
    districtPlaceholder: "Wybierz dzielnicę",
    districtRequired: "Wybierz dzielnicę z listy. Jeśli nie wiesz, wybierz Śródmieście.",
    saving: "Zapisuję…",
    previewLabel: (name: string) => `Podgląd widoku ${name}`,
    previewGreeting: "Dzień dobry!",
    previewTiles: ["Porozmawiajmy", "Wydarzenia", "Moje sprawy"],
    previewList: ["Propozycja dla Ciebie", "Ogłoszenia w okolicy", "Wydarzenia"],
    // Volunteer setup (§5.1, no AI)
    volunteerTitle: "W czym chcesz pomagać?",
    volunteerCategoriesHint: "Zaznacz wszystko, co Ci pasuje.",
    availabilityTitle: "Kiedy masz czas?",
    availability: {
      morning: "Rano",
      afternoon: "Po południu",
      evening: "Wieczorem",
      weekend: "W weekend",
    },
    distanceTitle: "Jak daleko możesz dojść lub dojechać?",
    distanceKm: (km: number) => `do ${km} km`,
    frequencyTitle: "Jak często chcesz dostawać propozycje?",
    frequency: {
      daily: "Raz dziennie",
      few_weekly: "Kilka razy w tygodniu",
      urgent_only: "Tylko pilne",
    } satisfies Record<SuggestFrequency, string>,
    acceptsUrgent: "Chcę też dostawać pilne prośby",
    acceptsPhoneHelp: "Mogę pomagać przez telefon",
  },

  home: {
    greeting: (name: string) => `Dzień dobry, ${name}!`,
    talkCta: "Porozmawiajmy",
    talkCtaHint: "Opowiedz o swoim dniu, a znajdziemy kogoś z sąsiedztwa, kto pomoże.",
    customCta: "Napisz albo powiedz, co sprawia trudność",
    suggestionsTitle: "Propozycja dla Ciebie",
    nearbyTitle: "Ogłoszenia w okolicy",
    eventsTitle: "Wydarzenia",
    noSuggestions: "Dziś nie mamy dla Ciebie propozycji. Zajrzyj do ogłoszeń w okolicy.",
    greetingPlain: "Dzień dobry!",
    seniorTitle: "Potrzebujesz pomocy?",
    helperTitle: "Pomagam",
    nearbyLink: "Zobacz ogłoszenia w okolicy",
    profileLink: "Mój profil i wygląd",
    mineLink: "Moje ogłoszenia",
    notificationsTitle: "Nowe dla Ciebie",
    markAllRead: "Oznacz wszystkie jako przeczytane",
    markRead: "Przeczytane",
    markReadFor: (text: string) => `Przeczytane: ${text}`,
    allRead: "Wszystko przeczytane.",
  },

  profile: {
    title: "Profil",
    aboutTitle: "O mnie",
    addressLabel: "Jak się do Ciebie zwracać?",
    addressHint: "Nieobowiązkowe. Na przykład: Pani Halino. Tak zwrócą się do Ciebie pomocnicy.",
    save: "Zapisz",
    saved: "Zapisano.",
    saveError: "Nie udało się zapisać. Spróbuj jeszcze raz.",
    roleTitle: "Jak korzystam",
    asksForHelp: "Szukam pomocy: porozmawiam z aplikacją o tym, co sprawia mi trudność.",
    canHelp: "Chcę pomagać innym",
    canHelpHint: "Będziemy czasem proponować, komu w okolicy możesz pomóc.",
    helperSettings: "Jak i kiedy pomagam",
    history: "Moja historia pomocy",
    appearance: "Wygląd i głos",
    appearanceHint: "Wielkość liter, kolory, prostszy widok, czytanie na głos.",
    orgPanel: "Panel organizacji",
    orgPanelHint: (names: string) => `Wydarzenia i prośby o telefon: ${names}`,
    help: "Pomoc i bezpieczeństwo",
    logoutBusy: "Wylogowuję…",
    city: (city: string) => `Miasto: ${city}`,
  },

  help: {
    title: "Pomoc",
    intro: "Tu znajdziesz odpowiedzi na częste pytania i numery, pod którymi ktoś pomoże.",
    faqTitle: "Częste pytania",
    faq: [
      {
        q: "Jak poprosić o pomoc?",
        a: "Na stronie głównej naciśnij „Porozmawiajmy”. Zadam kilka pytań i przygotuję ogłoszenie. Można też od razu napisać, co sprawia trudność.",
      },
      {
        q: "Czy to coś kosztuje?",
        a: "Nie. Pomoc sąsiadów i wolontariuszy jest bezpłatna. Nikt nie powinien prosić o pieniądze.",
      },
      {
        q: "Kto widzi moje dane?",
        a: "Inni widzą tylko imię i dzielnicę. Numer telefonu zobaczy tylko osoba, której go udostępnisz w rozmowie.",
      },
      {
        q: "Jak zwiększyć litery?",
        a: "W profilu wybierz „Wygląd”. Można tam powiększyć litery, zmienić kolory albo wybrać prostszy widok.",
      },
      {
        q: "Ktoś zachowuje się niewłaściwie. Co zrobić?",
        a: "Po spotkaniu odpowiedz na pytanie „Czy pomoc się odbyła?” przyciskiem „Coś poszło nie tak” i opisz, co się stało. Sprawdzimy każde zgłoszenie.",
      },
    ],
    appearanceLink: "Zmień wygląd",
    reportTitle: "Zgłoś problem",
    reportBody:
      "Problem z osobą albo spotkaniem zgłosisz w rozmowie z tą osobą: wybierz „Czy pomoc się odbyła?”, a potem „Coś poszło nie tak”.",
    reportLink: "Przejdź do rozmów",
    scamTitle: "Uwaga na oszustów",
    scamBody:
      "Nikt z Pomożesz? nie poprosi o pieniądze, kod z SMS-a ani numer karty. Jeśli ktoś tak robi, rozłącz się i zadzwoń do bliskiej osoby albo na policję.",
    emergencyTitle: "W nagłym wypadku",
    emergencyBody: "Gdy grozi niebezpieczeństwo, dzwoń od razu.",
  },

  interview: {
    title: "Porozmawiajmy",
    intro:
      "Zadam kilka krótkich pytań. Można mówić albo pisać. Rozmowę da się skończyć w każdej chwili.",
    enough: "Wystarczy",
    send: "Wyślij",
    answerLabel: "Odpowiedź",
    thinking: "Zastanawiam się…",
    slow: "To trwa dłużej niż zwykle. Można od razu wybrać, z czym ostatnio jest trudno:",
    resultsTitleFor: (a: AddressStyle) =>
      ({
        pani: "Ktoś z sąsiedztwa może Pani pomóc",
        pan: "Ktoś z sąsiedztwa może Panu pomóc",
        ty: "Ktoś z sąsiedztwa może Ci pomóc",
        unknown: "Ktoś z sąsiedztwa może pomóc",
      })[a],
    resultsHint: "Dzieli nas od tego jedno kliknięcie: wystarczy nacisnąć „Opublikuj”.",
    /** Screen-reader heading of the results step when there is no card. */
    doneTitle: "Rozmowa zakończona",
    /** Shown and read on the start screen and above the cards. */
    checkNoteFor: (a: AddressStyle) =>
      `Asystent stara się dobrze zrozumieć, ale może się pomylić. Warto sprawdzić, czy wszystko się zgadza, ${
        {
          pani: "zanim Pani opublikuje.",
          pan: "zanim Pan opublikuje.",
          ty: "zanim opublikujesz.",
          unknown: "zanim ogłoszenie trafi do sąsiadów.",
        }[a]
      }`,
    eventMatchesTitle: "To może zainteresować",
    proposalTitle: "Pomysł na spotkanie",
    proposalCta: "Zaproponuj to",
    nothingFound:
      "Tym razem nie mam propozycji ogłoszenia. Zawsze można napisać, co ostatnio sprawia trudność.",
    start: "Zaczynamy",
    startHint: "W trybie głosowym przeczytam pytania na głos.",
    questionLabel: "Pytanie",
    sent: "Wysłano odpowiedź.",
    evidence: (words: string) => `Z rozmowy: „${words}”`,
    tilesTitle: "Albo od razu: z czym ostatnio jest trudno?",
    eventLink: "Zobacz wydarzenie",
    proposalSent: "Dziękuję! Przekażę ten pomysł organizacjom w mieście.",
    restart: "Porozmawiajmy jeszcze raz",
    closed: "Ta rozmowa jest już zakończona.",
    resultsRead: (n: number) =>
      n === 1 ? "Mam jedną propozycję ogłoszenia." : `Mam ${n} propozycje ogłoszeń.`,
    /** Read aloud after the titles, so the next step is clear without the screen. */
    resultsReadNext:
      "Dzieli nas od tego jedno kliknięcie: wystarczy nacisnąć Opublikuj pod propozycją. Bez tego nic nie opublikuję.",
    answerRequired: "Proszę napisać albo powiedzieć odpowiedź. Można też nacisnąć „Wystarczy”.",
  },

  announcement: {
    publish: "Opublikuj",
    published: "Opublikowane! Szukamy pomocnika.",
    edit: "Zmień",
    customTitle: "Co ostatnio sprawia trudność?",
    customLabel: "Jednym zdaniem: co jest trudne albo co czeka na później?",
    customPlaceholder: "Np. ciężko mi nosić zakupy, najlepiej w czwartek",
    summaryTitle: "Proszę sprawdzić, czy dobrze rozumiem",
    fieldTitle: "Co trzeba zrobić",
    fieldWhen: "Kiedy",
    fieldMode: "Jak",
    modes: { in_person: "Na miejscu", phone: "Przez telefon" } satisfies Record<HelpMode, string>,
    urgency: { normal: "Bez pośpiechu", soon: "W tym tygodniu", urgent: "Pilne" } satisfies Record<
      Urgency,
      string
    >,
    status: {
      open: "Szukamy pomocnika",
      matched: "Pomocnik znaleziony",
      done: "Zrobione",
      cancelled: "Odwołane",
    } satisfies Record<AnnouncementStatus, string>,
    statusMatchedWith: (name: string) => `${name} chętnie pomoże`,
    statusScheduled: (when: string) => `Umówione: ${when}`,
    cancel: "Odwołaj ogłoszenie",
    cancelConfirm: "Na pewno odwołać? Pomocnik dostanie wiadomość.",
    mineTitle: "Moje ogłoszenia",
    mineEmpty: "Nie masz jeszcze ogłoszeń.",
    addressAs: (form: string) => `Zwracaj się: ${form}`,
    sourceEventCompanion: "Towarzystwo na wydarzenie",
    publishing: "Publikuję…",
    publishError: "Nie udało się opublikować. Proszę spróbować jeszcze raz.",
    seeMine: "Zobacz moje ogłoszenia",
    fieldCategory: "Rodzaj pomocy",
    fieldDescription: "Szczegóły",
    fieldUrgency: "Jak pilne",
    saveChanges: "Zapisz zmiany",
    titleRequired: "Proszę krótko napisać, co trzeba zrobić.",
    whenRequired: "Proszę napisać, kiedy byłoby dobrze.",
    modeRequired: "Proszę wybrać co najmniej jedną możliwość.",
    textRequired: "Proszę napisać albo powiedzieć chociaż kilka słów.",
    preparing: "Przygotowuję ogłoszenie…",
    slow: "To trwa dłużej niż zwykle. Można od razu wybrać rodzaj pomocy:",
    followUpLabel: "Odpowiedź",
    followUpRequired: "Proszę odpowiedzieć jednym zdaniem.",
    chosenCategory: (name: string) => `Wybrany rodzaj pomocy: ${name}`,
    readSummary: (title: string, when: string) =>
      `${title}. Kiedy: ${when}. Jeśli się zgadza, proszę nacisnąć Opublikuj. Jeśli nie, Zmień.`,
  },

  suggestion: {
    helpCta: "Chętnie pomogę",
    notNow: "Nie tym razem",
    whyTitle: "Dlaczego Ty?",
    introTitle: "Pierwsza wiadomość",
    introHint: "Możesz ją zmienić przed wysłaniem.",
    sendOffer: "Wyślij",
    offerSent: "Wysłano. Damy znać, gdy będzie odpowiedź.",
    filters: { category: "Rodzaj pomocy", distance: "Odległość", all: "Wszystkie" },
    // Matching screens (MATCH)
    distanceOptions: { 1: "do 1 km", 3: "do 3 km", 5: "do 5 km", 10: "do 10 km" } as Record<
      number,
      string
    >,
    tabs: { mine: "Moje ogłoszenia", nearby: "W okolicy" },
    tabsLabel: "Które ogłoszenia pokazać",
    nearbyTitle: "Ogłoszenia w okolicy",
    nearbyHint: "Najpierw te, które najbardziej do Ciebie pasują.",
    nearbyEmpty: "W tej okolicy nikt teraz nie szuka pomocy.",
    nearbyEmptyHint: "Spróbuj większej odległości albo innego rodzaju pomocy.",
    from: (name: string) => `Prośba od: ${name}`,
    eventCta: "Zobacz wydarzenie",
    eventFrom: (org: string) => `Organizuje: ${org}`,
    dismissed: "Ukryte. Ta propozycja już się nie pokaże.",
    seeNearby: "Zobacz ogłoszenia w okolicy",
    details: "Szczegóły",
    notFound: "Nie ma już tego ogłoszenia. Mogło zostać odwołane albo ktoś już pomaga.",
    offerTitle: "Chętnie pomogę",
    drafting: "Przygotowuję pierwszą wiadomość…",
    introFallback: "Dzień dobry! Chętnie pomogę. Kiedy będzie wygodnie?",
    introRequired: "Napisz kilka słów, żeby było wiadomo, kto pisze.",
    alreadyOffered: "Twoja propozycja już czeka na odpowiedź.",
    notOpen: "Ktoś już pomaga przy tym ogłoszeniu. Dziękujemy!",
    goToConversation: "Przejdź do rozmowy",
  },

  connection: {
    status: {
      offered: "Czeka na odpowiedź",
      accepted: "Pomoc przyjęta",
      declined: "Zamknięte",
      done: "Zrobione",
      problem: "Zgłoszony problem",
      cancelled: "Odwołane",
    } satisfies Record<ConnectionStatus, string>,
    offerTitle: (name: string) => `${name} chce pomóc`,
    accept: "Tak, zgadzam się",
    decline: "Nie, dziękuję",
    cancel: "Odwołaj pomoc",
    cancelledKind: "Odwołane. Ogłoszenie znowu czeka na pomocnika.",
    sharePhone: "Udostępnij numer telefonu",
    phoneShared: "Numer telefonu udostępniony",
    call: "Zadzwoń",
    schedule: "Ustal termin",
    tipsTitle: "Kilka rad przed spotkaniem",
    tips: [
      "Spotkajcie się najpierw w miejscu publicznym.",
      "Nie przekazujcie sobie pieniędzy ani kart płatniczych.",
      "Coś budzi niepokój? Wystarczy to zgłosić — sprawdzimy.",
    ],
    block: "Zablokuj tę osobę",
    // Matching screens (MATCH)
    listTitle: "Rozmowy",
    listEmpty: "Na razie nie ma tu rozmów.",
    listEmptyHint: "Tutaj pojawią się propozycje pomocy i rozmowy o nich.",
    waitingForYou: "Nowa propozycja pomocy",
    youHelp: (name: string) => `Pomagasz: ${name}`,
    helpsYou: (name: string) => `Pomocnik: ${name}`,
    offersTitle: "Kto chce pomóc",
    noOffersYet: "Jeszcze nikt się nie zgłosił. Damy znać, gdy ktoś zechce pomóc.",
    introFrom: (name: string) => `Wiadomość od: ${name}`,
    acceptQuestion: (name: string) => `Czy ${name} może pomóc?`,
    acceptHint: "Po zgodzie możecie do siebie pisać i ustalić szczegóły.",
    scheduleLabel: "Termin spotkania",
    scheduleHint: "Jeśli już wiecie kiedy. Można to też ustalić w rozmowie.",
    scheduled: (when: string) => `Termin: ${when}`,
    waitingFor: (name: string) => `Czekamy na odpowiedź: ${name}.`,
    accepted: (name: string) => `${name} przyjmuje pomoc. Możecie pisać poniżej.`,
    acceptedForSenior: "Pomoc przyjęta. Można teraz pisać poniżej.",
    declinedInfo: "Ta propozycja jest zamknięta. Dziękujemy za chęć pomocy.",
    cancelledInfo: "Ta pomoc została odwołana.",
    withdraw: "Wycofaj propozycję",
    cancelConfirm: "Na pewno odwołać? Druga osoba dostanie wiadomość.",
    keep: "Nie odwołuj",
    shareConfirm: (name: string) => `Udostępnić numer telefonu? Zobaczy go tylko: ${name}.`,
    phoneLabel: "Telefon",
    actionFailed: "Nie udało się. Spróbujmy jeszcze raz.",
    confirmCta: "Czy pomoc się odbyła?",
    afterMeeting: "Gdy pomoc już się odbędzie",
    notFound: "Nie ma takiej rozmowy.",
    addressAs: (form: string) => `Zwracaj się: ${form}`,
    otherPhoneHidden: (name: string) => `${name} może udostępnić swój numer w tej rozmowie.`,
    sent: "Wysłano. Damy znać, gdy będzie odpowiedź.",
    signInFirst: "Najpierw trzeba się zalogować numerem telefonu.",
    signIn: "Zaloguj się",
  },

  chat: {
    title: (name: string) => `Rozmowa: ${name}`,
    label: "Wiadomość",
    placeholder: "Treść wiadomości",
    send: "Wyślij",
    empty: "Napiszcie pierwszą wiadomość.",
    newMessages: (n: number) => (n === 1 ? "Nowa wiadomość" : `Nowe wiadomości: ${n}`),
    // Matching screens (MATCH)
    log: "Wiadomości",
    you: "Ja",
    sending: "Wysyłam…",
    sendFailed: "Nie wysłano. Spróbujmy jeszcze raz za chwilę.",
    closedUntilAccepted: "Napiszecie do siebie, gdy propozycja zostanie przyjęta.",
    closed: "Ta rozmowa jest zamknięta.",
    newFrom: (name: string, body: string) => `${name} pisze: ${body}`,
  },

  afterHelp: {
    title: "Po spotkaniu",
    question: "Czy pomoc się odbyła?",
    withHelper: (name: string) => `Kto pomagał: ${name}`,
    withSenior: (name: string) => `Pomoc dla: ${name}`,
    scheduled: (when: string) => `Umówione na: ${when}`,
    yes: "Tak, odbyła się",
    problem: "Coś poszło nie tak",
    problemNote: "Co się stało? Wystarczy kilka słów (nieobowiązkowe)",
    problemSend: "Wyślij",
    durationTitle: "Ile czasu to zajęło?",
    durationHint: "Zapiszemy to w Twojej historii pomocy.",
    durations: { 30: "30 min", 60: "1 godz.", 120: "2 godz.", 180: "Dłużej" } as Record<
      number,
      string
    >,
    durationSend: "Zapisz",
    waitingForOther: (name: string) =>
      `Dziękujemy za odpowiedź. Czekamy jeszcze, co powie ${name}.`,
    changeAnswer: "Zmień odpowiedź",
    doneHelper: "Gotowe. Ta pomoc jest już w Twojej historii.",
    doneSenior: "Gotowe. Cieszymy się, że się udało.",
    historyLink: "Zobacz historię pomocy",
    problemSaved:
      "Przykro nam, że tak wyszło. Jeśli chcesz, opisz to w „Zgłoś problem”. Ktoś z naszego zespołu to przeczyta.",
    notArranged: "Ta pomoc nie została umówiona, więc nie ma czego potwierdzać.",
    thanksCta: "Dziękuję",
    thanksTitle: "Chcesz podziękować?",
    thanksHint: (name: string) => `${name} dostanie wiadomość. Można bez słów, jednym przyciskiem.`,
    thanksMessageLabel: "Kilka słów od siebie (nieobowiązkowe)",
    thanksSent: "Podziękowanie wysłane.",
    thanksYouSent: "Twoje podziękowanie:",
    thanksForYou: (name: string) => `${name} dziękuje Ci za pomoc:`,
    thanksNoWords: "(bez słów, samo „Dziękuję”)",
    /** Printable history (/zestawienie). The disclaimer wording is fixed by §10. */
    statement: {
      title: "Zestawienie pomocy",
      disclaimer: "Zestawienie z aplikacji — nie jest zaświadczeniem",
      disclaimerLong:
        "Te dane pochodzą z aplikacji Pomożesz?. Każdą pomoc potwierdziły obie strony. Zaświadczenie może wystawić tylko fundacja.",
      person: "Osoba pomagająca",
      generated: "Stan na",
      totalsTitle: "Podsumowanie",
      helps: "Potwierdzone pomoce",
      time: "Łączny czas",
      events: "Pomoc przy wydarzeniach",
      listTitle: "Szczegóły",
      colDate: "Data",
      colWhat: "Co",
      colTime: "Czas",
      kindHelp: "Pomoc sąsiedzka",
      kindEvent: "Pomoc przy wydarzeniu",
      thanks: "Podziękowanie:",
      noTime: "—",
      print: "Drukuj albo zapisz jako PDF",
      printHint: "W oknie drukowania wybierz „Zapisz jako PDF”, jeśli chcesz plik.",
      empty: "Nie ma jeszcze potwierdzonej pomocy, więc zestawienie jest puste.",
      showThanks: "Dołącz podziękowania",
    },
    errors: {
      not_accepted: "Ta pomoc nie została jeszcze przyjęta.",
      already_done: "Obie strony już potwierdziły tę pomoc.",
      not_confirmed: "Podziękować można, gdy obie strony potwierdzą pomoc.",
    } as Record<string, string>,
  },

  history: {
    title: "Moja historia pomocy",
    totals: (helps: number, hours: string, events: number) =>
      `Pomoce: ${helps} · Czas: ${hours} · Wydarzenia: ${events}`,
    helpsLabel: "Pomoce",
    timeLabel: "Czas",
    eventsLabel: "Wydarzenia",
    empty: "Tu pojawi się każda pomoc, którą potwierdzicie.",
    thanksFrom: "Podziękowanie",
    note: "To Twoja historia pomocy. W przyszłości fundacje będą mogły na jej podstawie wystawić zaświadczenie.",
    // History screen (Pitch & data)
    summaryTitle: "Podsumowanie",
    listTitle: "Wszystkie pomoce",
    kindHelp: "Pomoc",
    kindEventHelper: "Pomoc przy wydarzeniu",
    noDuration: "Czas nie został podany",
    thanksNoMessage: "„Dziękuję”",
    emptyTitle: "Jeszcze nic tu nie ma",
    emptyAction: "Zobacz ogłoszenia w okolicy",
    // Volunteer setup form, Profil → Pomagam (Pitch & data). Field labels reuse `onboarding`.
    settingsTitle: "Jak chcę pomagać",
    settingsIntro: "Na tej podstawie wybieramy, kogo Ci zaproponować. Zawsze możesz to zmienić.",
    canHelp: "Chcę pomagać innym",
    canHelpHint: "Wyłącz, a nie dostaniesz propozycji pomocy.",
    categoriesError: "Zaznacz przynajmniej jedną rzecz, w której chcesz pomagać.",
    availabilityHint: "Zaznacz wszystko, co pasuje.",
    distanceHint: "Liczymy w linii prostej od Twojej dzielnicy.",
    frequencyHints: {
      daily: "Najwyżej jedna propozycja dziennie",
      few_weekly: "Najwyżej trzy propozycje w tygodniu",
      urgent_only: "Tylko gdy ktoś potrzebuje pomocy szybko",
    } satisfies Record<SuggestFrequency, string>,
    acceptsUrgentHint: "Na przykład zakupy jeszcze dziś.",
    acceptsPhoneHelpHint: "Rozmowa albo pomoc z telefonem bez wychodzenia z domu.",
    save: "Zapisz ustawienia",
    saving: "Zapisuję…",
    saved: "Zapisano. Propozycje będą do tego pasować.",
    unsaved: "Masz niezapisane zmiany.",
    saveError: "Nie udało się zapisać. Sprawdź internet i spróbuj jeszcze raz.",
    historyLink: "Moja historia pomocy",
    statementLink: "Zestawienie do druku",
  },

  events: {
    title: "Wydarzenia",
    intro: "Spotkania w Gliwicach. Zapis jednym przyciskiem.",
    thisWeek: "Ten tydzień",
    later: "Później",
    empty: "Na razie nie ma wydarzeń. Zaproponuj swoje!",
    listLabel: (section: string) => `Wydarzenia: ${section}`,
    signUp: "Zapisz się",
    signedUp: "Jesteś na liście",
    signedUpHelper: "Pomagasz przy tym wydarzeniu",
    waitlist: "Lista rezerwowa",
    waitlistInfo:
      "Brak wolnych miejsc. Jesteś na liście rezerwowej: damy znać, gdy coś się zwolni.",
    joinWaitlist: "Zapisz mnie na listę rezerwową",
    cancelSignup: "Wypisz się",
    cancelled: "Wypisano Cię z wydarzenia.",
    needCompanion: "Potrzebuję kogoś do towarzystwa",
    needCompanionHint:
      "Poszukamy sąsiada, który pójdzie z Tobą. Zobaczysz to w swoich ogłoszeniach.",
    companionOn: "Szukamy dla Ciebie towarzystwa.",
    helperSignUp: "Pomogę przy wydarzeniu",
    helperHint: (n: number) =>
      n === 1
        ? "Organizator szuka jednej osoby do pomocy."
        : `Organizator szuka osób do pomocy: ${n}.`,
    started: "To wydarzenie już się zaczęło.",
    share: "Podaj dalej",
    shareText: (title: string, when: string) => `${title}, ${when}. Chodź ze mną!`,
    shareDone: "Wysłane. Dziękujemy, że podajesz dalej.",
    copyLink: "Kopiuj link",
    linkCopied: "Link skopiowany.",
    showQr: "Pokaż kod QR",
    hideQr: "Schowaj kod QR",
    qrTitle: "Pokaż ten kod znajomym",
    qrHint: "Wystarczy, że zrobią zdjęcie aparatem w telefonie.",
    linkForFriends: "Link do tego wydarzenia:",
    qrAlt: (title: string) => `Kod QR z linkiem do wydarzenia: ${title}`,
    free: "Bezpłatne",
    paid: "Płatne",
    spotsLeft: (n: number) => (n === 0 ? "Brak miejsc" : `Wolne miejsca: ${n}`),
    noLimit: "Bez limitu miejsc",
    seniorsTeach: "Seniorzy uczą",
    volunteersNeeded: (n: number) => `Potrzebni pomocnicy: ${n}`,
    accessibility: {
      title: "Dostępność",
      wheelchair: "Dostęp dla wózka",
      noWheelchair: "Brak dostępu dla wózka",
      toilet: "Toaleta na miejscu",
      noToilet: "Brak toalety na miejscu",
      quietRoom: "Ciche miejsce do odpoczynku",
      unknown: "Organizator nie podał informacji o dostępności.",
    },
    organizer: "Organizator",
    place: "Miejsce",
    when: "Kiedy",
    about: "O wydarzeniu",
    details: "Szczegóły",
    seeAll: "Wszystkie wydarzenia",
    readAloudText: (title: string, when: string, place: string) =>
      `${title}. ${when}. Miejsce: ${place}.`,
    notFound: "Nie ma takiego wydarzenia. Może zostało odwołane.",
    signInFirst: "Zaloguj się, żeby zobaczyć wydarzenia i się zapisać.",
    signIn: "Zaloguj się",
    viewList: "Lista",
    viewCalendar: "Kalendarz",
    viewLabel: "Widok wydarzeń",
    calendarTitle: "Kalendarz wydarzeń",
    prevMonth: "Poprzedni miesiąc",
    nextMonth: "Następny miesiąc",
    weekdaysShort: ["pon.", "wt.", "śr.", "czw.", "pt.", "sob.", "niedz."],
    weekdaysLong: ["poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela"],
    /** Polish plural: 1 wydarzenie, 2–4 / 22–24 wydarzenia, 5–21 / 25+ wydarzeń. */
    dayCount: (n: number) => {
      const few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20);
      return n === 1 ? "1 wydarzenie" : few ? `${n} wydarzenia` : `${n} wydarzeń`;
    },
    /** `count` = dayCount(n), or null for a day with nothing on. */
    dayLabel: (day: string, count: string | null) =>
      count ? `${day}: ${count}` : `${day}: nic się nie dzieje`,
    dayEmpty: "Tego dnia nic się nie dzieje.",
    monthEmpty: "W tym miesiącu nie ma wydarzeń.",
    pickDay: "Wybierz dzień z kropką, żeby zobaczyć wydarzenia.",
    today: "dziś",
    proposeCta: "Zaproponuj wydarzenie",
    proposeTitle: "Zaproponuj wydarzenie",
    proposeIntro:
      "Brakuje Ci jakiegoś spotkania w okolicy? Napisz albo powiedz, a przekażemy pomysł bibliotekom, klubom i fundacjom.",
    proposeLabel: "Jakie spotkanie by Ci się przydało?",
    proposeHint: "Na przykład: klub książki w bibliotece raz w miesiącu.",
    proposeEmpty: "Napisz albo powiedz kilka słów o pomyśle.",
    proposeCanLead: "Mogę je poprowadzić",
    proposeCanLeadHint:
      "Na przykład nauczyć szycia albo gry w szachy. Takie spotkania mają znak „Seniorzy uczą”.",
    proposeSend: "Wyślij propozycję",
    proposeSent: "Dziękujemy! Przekażemy pomysł organizacjom w mieście.",
    proposeAnother: "Zaproponuj coś jeszcze",
    myProposals: "Twoje propozycje",
    proposalStatus: {
      new: "Czeka na organizatora",
      accepted: "Organizator to przygotowuje",
      declined: "Tym razem się nie uda",
    },
    /** Organization panel (/organizacja), for org members only. */
    org: {
      title: "Panel organizacji",
      notMember:
        "Ten panel jest dla bibliotek, klubów i fundacji, które współpracują z nami. Jeśli prowadzisz taką organizację, napisz do nas, a umówimy spotkanie.",
      pickOrg: "Organizacja",
      nav: {
        label: "Sekcje panelu",
        events: "Wydarzenia",
        proposals: "Propozycje seniorów",
        contacts: "Prośby o kontakt",
        reports: "Zgłoszenia",
      },
      count: (n: number) => (n ? ` (${n})` : ""),
      // events
      addEvent: "Dodaj wydarzenie",
      noEvents:
        "Nie macie jeszcze wydarzeń. Dodajcie pierwsze albo zajrzyjcie do propozycji seniorów.",
      going: (going: number, capacity: number | null) =>
        capacity == null ? `Zapisani: ${going}` : `Zapisani: ${going} z ${capacity}`,
      waitlist: (n: number) => `Lista rezerwowa: ${n}`,
      helpers: (going: number, needed: number) => `Pomocnicy: ${going} z ${needed}`,
      ended: "Zakończone",
      fromProposal: "Z propozycji seniora",
      edit: "Zmień",
      preview: "Zobacz, jak to widzą seniorzy",
      // form
      newTitle: "Nowe wydarzenie",
      editTitle: "Zmień wydarzenie",
      fromProposalTitle: "Wydarzenie z propozycji",
      proposalQuote: (name: string) => `Propozycja od: ${name}`,
      fTitle: "Nazwa",
      fTitleHint: "Krótko i zwyczajnie, np. „Bingo w bibliotece”.",
      fDescription: "Opis",
      fDescriptionHint: "Co będzie się działo i czy trzeba coś ze sobą wziąć.",
      fPlace: "Nazwa miejsca",
      fAddress: "Adres",
      fDate: "Dzień",
      fStart: "Początek",
      fEnd: "Koniec",
      fCapacity: "Liczba miejsc",
      fNoLimit: "Bez limitu miejsc",
      fCategory: "Rodzaj",
      fCategoryHint: "Na przykład: spotkanie, warsztaty, kultura, ruch.",
      fVolunteers: "Ilu pomocników potrzebujecie?",
      fFree: "Wstęp bezpłatny",
      fSeniorsTeach: "Prowadzi senior („Seniorzy uczą”)",
      fAccessibility: "Dostępność",
      fYes: "Tak",
      fNo: "Nie",
      fUnknown: "Nie wiem",
      fNotes: "Uwagi o dostępności",
      fNotesHint: "Na przykład: wejście po trzech schodkach, winda od podwórza.",
      save: "Zapisz wydarzenie",
      saved: "Zapisano.",
      created: "Wydarzenie dodane. Seniorzy już je widzą.",
      required: "To pole jest potrzebne.",
      endAfterStart: "Koniec musi być później niż początek.",
      notPast: "Ten termin już minął.",
      capacityNumber: "Wpisz liczbę większą od zera albo zaznacz „Bez limitu miejsc”.",
      // proposals
      noProposals: "Nie ma nowych propozycji od seniorów.",
      canLead: "Chce poprowadzić",
      fromWho: (name: string, district: string) => (district ? `${name}, ${district}` : name),
      makeEvent: "Przygotuj wydarzenie",
      decline: "Tym razem nie",
      declineConfirm: "Na pewno? Senior zobaczy, że tym razem się nie uda.",
      declineYes: "Tak, odrzuć",
      proposalStatus: {
        new: "Nowa",
        accepted: "Przyjęta",
        declined: "Odrzucona",
      },
      handledBy: (org: string) => `Zajmuje się: ${org}`,
      seeEvent: "Zobacz wydarzenie",
      // support contacts
      contactsIntro:
        "Te osoby poprosiły o telefon od fundacji. Widzicie tylko imię, numer i temat. Treści rozmowy z aplikacją nie przekazujemy.",
      noContacts: "Nie ma próśb o kontakt.",
      callBy: (when: string) => `Oddzwonić do: ${when}`,
      overdue: "Po terminie",
      escalated: "Przekazane koordynatorowi miasta",
      contactStatus: { new: "Czeka na telefon", contacted: "Skontaktowano", closed: "Zamknięte" },
      callNow: (name: string) => `Zadzwoń: ${name}`,
      markContacted: "Skontaktowano",
      markClosed: "Zamknij",
      noPhone: "Brak numeru telefonu",
      topicNames: {
        zdrowie: "Zdrowie",
        kryzys: "Trudne chwile, kryzys",
        samotnosc: "Samotność",
        przemoc: "Przemoc",
        socjalne: "Sprawy socjalne",
        oszustwo: "Oszustwo",
        demencja: "Pamięć, demencja",
      } as Record<string, string>,
      // reports
      reportsIntro: "Zgłoszenia „Coś poszło nie tak” od seniorów i wolontariuszy.",
      reportsIntroOrg: "Zgłoszenia dotyczące Waszych wydarzeń.",
      noReports: "Nie ma zgłoszeń.",
      reportWho: (from: string, about: string) => `Zgłasza: ${from} · dotyczy: ${about}`,
      reportEvent: (title: string) => `Wydarzenie: ${title}`,
      reviewed: "Przejrzane",
      markReviewed: "Oznacz jako przejrzane",
      unreviewed: "Do przejrzenia",
      errors: {
        invalid_time: "Koniec musi być później niż początek.",
        in_past: "Ten termin już minął.",
        proposal_handled: "Ktoś już zajął się tą propozycją.",
        forbidden: "Nie masz dostępu do tej organizacji.",
      } as Record<string, string>,
    },
    errors: {
      event_started: "To wydarzenie już się zaczęło. Zapisy są zamknięte.",
    } as Record<string, string>,
  },

  /** Fixed support screen (§5.2). Written by us, never by the AI. Read aloud in voice mode. */
  support: {
    warm: "Dziękuję za zaufanie. To ważne. Są ludzie, którzy pomogą w tym lepiej niż ja.",
    callbackQuestion:
      "Czy poprosić kogoś z fundacji, która pomaga w takich sprawach, żeby zadzwonił?",
    callbackYes: "Tak",
    callbackNo: "Nie, dziękuję",
    callbackPromise: (when: string) =>
      `Ktoś zadzwoni najpóźniej ${when}. Jeśli to pilne, proszę zadzwonić od razu:`,
    callbackNoOrg:
      "Nie mamy jeszcze fundacji, która oddzwoni w tej sprawie. Proszę zadzwonić pod jeden z numerów poniżej.",
    dontWait: "Nie chcesz czekać?",
    call: "Zadzwoń",
    call112: "Zadzwoń 112",
    open247: "Całą dobę",
    notThis: "To nie o to chodziło",
    tilesTitle: "Z czym ostatnio jest trudno?",
    whereTitle: "Gdzie szukać wsparcia",
    /** Gendered variants of `warm` / `callbackQuestion` for reading aloud; null = neutral wording. */
    warmFor: (g: "f" | "m" | null) =>
      g === "f"
        ? "Dziękuję, że Pani o tym powiedziała. To ważne. Są ludzie, którzy pomogą w tym lepiej niż ja."
        : g === "m"
          ? "Dziękuję, że Pan o tym powiedział. To ważne. Są ludzie, którzy pomogą w tym lepiej niż ja."
          : "Dziękuję za zaufanie. To ważne. Są ludzie, którzy pomogą w tym lepiej niż ja.",
    callbackQuestionFor: (g: "f" | "m" | null) =>
      g === "f"
        ? "Czy chce Pani, żeby zadzwonił do Pani ktoś z fundacji, która pomaga w takich sprawach?"
        : g === "m"
          ? "Czy chce Pan, żeby zadzwonił do Pana ktoś z fundacji, która pomaga w takich sprawach?"
          : "Czy poprosić kogoś z fundacji, która pomaga w takich sprawach, żeby zadzwonił?",
    dangerLead: "Jeśli teraz grozi niebezpieczeństwo, proszę od razu zadzwonić.",
    callbackSending: "Wysyłam prośbę…",
    callbackDeclined: "Dobrze. Numery są poniżej, gdyby były potrzebne.",
    callbackError: "Nie udało się wysłać prośby. Proszę zadzwonić pod jeden z numerów poniżej.",
    resourcesError: "Nie udało się wczytać numerów. W nagłym wypadku proszę dzwonić pod 112.",
    /** Visually hidden after the visible „Zadzwoń <number>”, so the accessible name starts with it (WCAG 2.5.3). */
    callToHidden: (name: string) => `, ${name}`,
    homeLink: "Wróć na stronę główną",
  },

  report: {
    title: "Zgłoś problem",
    reasonLabel: "Co się stało?",
    reasonHint: "Kilka słów wystarczy. Zgłoszenie przeczyta ktoś z naszego zespołu.",
    reasonEmpty: "Napisz albo powiedz, co się stało.",
    send: "Wyślij zgłoszenie",
    sent: "Dziękujemy. Ktoś z naszego zespołu to sprawdzi.",
    blockCta: "Zablokuj tę osobę",
    blockQuestion: (name: string) =>
      `Zablokować: ${name}? Nie zobaczycie już swoich ogłoszeń i nie napiszecie do siebie.`,
    blockYes: "Tak, zablokuj",
    blocked: "Zablokowano. Ta osoba nie zobaczy już Twoich ogłoszeń i nie napisze do Ciebie.",
    error: "Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.",
  },

  /**
   * Notification texts. Params (set by the backend job that notifies):
   * `firstName` = the other person, `title` = announcement/event title,
   * `startsAt` = ISO time (formatted here), `orgName` = organization name.
   * Pass `now` (client-side, after mount) to get „dziś” / „jutro”.
   */
  notifications: {
    suggestion_new: (p: Params) =>
      p.firstName
        ? `${s(p, "firstName")} potrzebuje pomocy: ${s(p, "title")}`.trim()
        : `Mamy propozycję dla Ciebie: ${s(p, "title", "ktoś w okolicy potrzebuje pomocy")}`,
    connection_offered: (p: Params) =>
      `${s(p, "firstName", "Ktoś")} chętnie pomoże: ${s(p, "title")}`.trim(),
    connection_accepted: (p: Params) =>
      `${s(p, "firstName", "Ktoś")} zgadza się na pomoc: ${s(p, "title")}`.trim(),
    connection_declined: (p: Params) =>
      `Tym razem pomoc przy „${s(p, "title", "ogłoszeniu")}” nie jest potrzebna. Dziękujemy za chęci!`,
    connection_cancelled: (p: Params) =>
      `Odwołano: „${s(p, "title", "pomoc")}”. Damy znać, gdy pojawi się coś nowego.`,
    message_new: (p: Params) => `Nowa wiadomość od: ${s(p, "firstName", "Twojego rozmówcy")}`,
    meeting_reminder: (p: Params, now?: Date) =>
      `Przypomnienie: ${when(p, now) || "wkrótce"} spotkanie z: ${s(p, "firstName", "Twoim rozmówcą")}`,
    confirm_prompt: (p: Params) =>
      `Czy pomoc się odbyła? ${p.title ? `„${s(p, "title")}”` : "Daj znać jednym przyciskiem."}${p.firstName ? ` · ${s(p, "firstName")}` : ""}`,
    thanks_received: (p: Params) => `${s(p, "firstName", "Ktoś")} dziękuje Ci za pomoc!`,
    thanks_reminder: (p: Params) =>
      `Możesz jeszcze podziękować: ${s(p, "firstName", "pomocnikowi")}`,
    event_reminder: (p: Params, now?: Date) =>
      `Przypomnienie: ${s(p, "title", "wydarzenie")}${when(p, now) ? `, ${when(p, now)}` : ""}`,
    event_waitlist_promoted: (p: Params) =>
      `Zwolniło się miejsce na „${s(p, "title", "wydarzenie")}”. Miejsce jest Twoje.`,
    event_invitation: (p: Params, now?: Date) =>
      `Zaproszenie: ${s(p, "title", "wydarzenie")}${when(p, now) ? `, ${when(p, now)}` : ""}`,
    // Organization side only (never sent to the senior): a call-back is past due,
    // or (escalated, for the city coordinator) `orgName` didn't call back in time.
    support_contact_reminder: (p: Params) =>
      p.escalated
        ? `Brak telefonu od „${s(p, "orgName", "organizacji")}” w terminie. Prośba o kontakt czeka na Ciebie.`
        : "Minął termin telefonu do osoby, która prosiła o wsparcie. Zadzwoń jak najszybciej.",
  } satisfies Record<NotificationKind, (p: Params, now?: Date) => string>,

  designSystem: {
    title: "System projektowy",
    intro:
      "Wszystkie kolory, rozmiary i elementy aplikacji. Przełącz widok, kolory i wielkość liter, by zobaczyć, jak dopasowują się do użytkownika.",
    sections: {
      switches: "Przełączniki",
      colours: "Kolory",
      contrast: "Kontrast (liczony na żywo)",
      type: "Typografia",
      spacing: "Odstępy",
      buttons: "Przyciski",
      fields: "Pola formularza",
      chips: "Kategorie i wybór",
      status: "Statusy",
      cards: "Karty",
      voice: "Tryb głosowy",
      feedback: "Stany: wczytywanie, pusto, błąd",
      navigation: "Nawigacja",
      notifications: "Powiadomienia",
      report: "Zgłoś problem i zablokuj",
      presets: "Podgląd widoków",
    },
    switchesHint: "Zmiany działają na całą aplikację i zostają zapamiętane.",
    tokenCol: "Token",
    valueCol: "Wartość",
    pairCol: "Para",
    ratioCol: "Kontrast",
    needCol: "Wymagane",
    resultCol: "Wynik",
    pass: "spełnia",
    fail: "nie spełnia",
    needText: "tekst",
    needUi: "element",
    contrastNote:
      "Liczone wzorem WCAG z kolorów aktywnego motywu. Prosty i wysoki kontrast celują w AAA (7:1).",
    typeScale: "Skala: 0,875 / 1 / 1,25 / 1,5 / 2 rem × widok × wielkość liter",
    weights: "Grubość 400 i 700",
    font: "Atkinson Hyperlegible Next — krój dla osób słabo widzących",
    states: {
      default: "Zwykły",
      pressed: "Wciśnięty",
      disabled: "Nieaktywny",
      focus: "Fokus z klawiatury",
    },
    variants: {
      primary: "Główny",
      secondary: "Drugorzędny",
      warm: "Ciepły („Dziękuję”, wydarzenia)",
      ghost: "Cichy",
      danger: "Ostrzeżenie",
      link: "Link",
    },
    sampleName: "Halina",
    sampleNameError: "Wpisz imię, np. Halina.",
    sampleCategories: [
      "Zakupy i apteka",
      "Wizyta u lekarza",
      "Podwiezienie",
      "Telefon i komputer",
      "Urzędy i papiery",
      "Drobne naprawy",
      "Spacer i rozmowa",
      "Rozmowa przez telefon",
      "Pomoc w domu",
      "Zwierzęta",
      "Towarzystwo na wydarzeniu",
      "Inne",
    ],
    sampleSuggestionTitle: "Pomoc w ustawieniu rozmów wideo z wnukiem",
    sampleSuggestionReason: "Pani Halina, 600 m od Ciebie. Znasz temat: telefon i komputer.",
    sampleAnnouncementWhen: "W tym tygodniu, po południu",
    sampleEventTitle: "Bingo w bibliotece",
    sampleEventWhen: "Środa, 11 grudnia, 15:00",
    sampleEventPlace: "Biblioteka Miejska, ul. Kościuszki 17",
    sampleQuestion: "Jak wygląda Pani zwykły dzień?",
    sampleTranscript: "Rano idę po bułki, potem oglądam telewizję…",
    sampleParams: "Przykładowe parametry",
    sub: {
      categories: "Kategorie",
      sizes: "Rozmiary",
      announcement: "Ogłoszenie",
      connection: "Połączenie",
      header: "Nagłówek ekranu",
      prostyHome: "Start w widoku Prosty",
      bottomNav: "Dolne menu (Młody, Standard)",
      bottomNavBadge: "Dolne menu z liczbą nowych powiadomień",
      headerNoHelp: "Nagłówek bez linku „Pomoc” (na samej stronie Pomoc)",
      speakStates: "Przycisk „Mów”: czeka i słucha",
      micButton: "„Mów” przy polu tekstowym",
      voiceField: "Pole tekstowe z głosem",
      panel: "Lista „Nowe dla Ciebie”",
      kinds: "Wszystkie rodzaje powiadomień",
    },
    micNote:
      "Przycisk pojawia się tylko w przeglądarce, która rozpoznaje mowę (np. Chrome). Gdzie indziej zostaje samo pole tekstowe.",
    reportNote: "Na tej stronie nic nie jest wysyłane.",
    presetsNote: "Tak wygląda wybór widoku w trakcie rejestracji osoby 65+.",
    sampleVoiceValue: "Potrzebuję pomocy z zakupami w czwartek.",
    sampleEventCategory: "Spotkanie",
    sampleThanks: "„Dziękuję, teraz codziennie rozmawiam z wnukiem!”",
    previewNote:
      "Podgląd. W aplikacji pasek jest przypięty do dołu ekranu i ukryty w widoku Prosty.",
    sample: "Pani Halina, 600 m od Ciebie, potrzebuje pomocy z rozmowami wideo.",
    pangram: "Zażółć gęślą jaźń. Pchnąć w tę łódź jeża lub ośm skrzyń fig.",
  },
} as const;

export type Copy = typeof pl;

import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Language = "ru" | "ky";

const copy = {
  ru: {
    appName: "Spark Up",
    signInTitle: "Вместе можем больше",
    signInSubtitle: "Войдите, чтобы продолжить свой путь волонтёра.",
    signUpTitle: "Начните с доброго дела",
    signUpSubtitle: "Создайте аккаунт и присоединяйтесь к сообществу.",
    email: "Электронная почта",
    password: "Пароль",
    signIn: "Войти",
    signUp: "Создать аккаунт",
    noAccount: "Ещё нет аккаунта?",
    hasAccount: "Уже есть аккаунт?",
    verifyEmail: "Подтвердите почту",
    verificationSent: "Мы отправили код подтверждения на вашу почту.",
    verificationCode: "Код из письма",
    verify: "Подтвердить",
    resendCode: "Отправить код ещё раз",
    loading: "Загружаем…",
    hello: "С возвращением",
    yourJourney: "Мой путь",
    approvedHours: "Подтверждённые часы",
    pendingHours: "На проверке",
    upcoming: "Предстоящие",
    nextEvent: "Ближайшее событие",
    noUpcoming: "Вы пока не записаны на события.",
    exploreEvents: "Найти событие",
    events: "События",
    eventsIntro: "Время провести его с пользой.",
    searchEvents: "Поиск событий",
    noEvents: "Пока нет опубликованных событий.",
    event: "Событие",
    eventDetails: "О событии",
    register: "Записаться",
    cancelRegistration: "Отменить запись",
    registrationDone: "Вы записаны на событие.",
    registrationCancelled: "Запись отменена.",
    eventFull: "Мест больше нет",
    eventClosed: "Запись закрыта",
    location: "Место",
    capacity: "Участники",
    hours: "Часы",
    hoursIntro: "Записывайте вклад, чтобы он не потерялся.",
    logHours: "Добавить часы",
    description: "Что вы делали?",
    hoursAmount: "Количество часов",
    submitHours: "Отправить на проверку",
    hoursSubmitted: "Часы отправлены на проверку.",
    hoursEmpty: "Записей пока нет.",
    statusPending: "На проверке",
    statusApproved: "Подтверждено",
    statusRejected: "Отклонено",
    profile: "Профиль",
    profileIntro: "Ваши данные и настройки.",
    displayName: "Имя",
    city: "Город",
    role: "Роль",
    roleVolunteer: "Волонтёр",
    roleMentor: "Наставник",
    roleCoordinator: "Координатор",
    roleModerator: "Модератор",
    roleAdministrator: "Администратор",
    preferences: "Настройки",
    language: "Язык",
    theme: "Тема",
    light: "Светлая",
    dark: "Тёмная",
    save: "Сохранить",
    profileSaved: "Профиль сохранён.",
    notifications: "Уведомления",
    notificationsEmpty: "Новых уведомлений нет.",
    signOut: "Выйти из аккаунта",
    retry: "Повторить",
    serverError: "Не удалось загрузить данные. Проверьте соединение и повторите попытку.",
    tryAgain: "Что-то пошло не так. Попробуйте ещё раз.",
    invalidHours: "Укажите от 0,25 до 24 часов и кратко опишите работу.",
    passwordTooShort: "Пароль должен содержать не менее 8 символов.",
    genericAuthError: "Не удалось выполнить вход. Проверьте данные и попробуйте снова.",
    codeError: "Не удалось подтвердить код. Проверьте его и попробуйте снова.",
    signInToJoin: "Войдите, чтобы записаться.",
    sendCode: "Получить новый код",
    projects: "Проекты",
    partners: "Партнёры",
    reports: "Отчёты",
    emptyProjects: "Проекты появятся здесь после публикации.",
  },
  ky: {
    appName: "Spark Up",
    signInTitle: "Бирге көбүрөөк жасайбыз",
    signInSubtitle: "Ыктыярчы катары жолуңузду улантуу үчүн кириңиз.",
    signUpTitle: "Жакшылык менен баштаңыз",
    signUpSubtitle: "Катталып, ыктыярчылар коомчулугуна кошулуңуз.",
    email: "Электрондук почта",
    password: "Сырсөз",
    signIn: "Кирүү",
    signUp: "Аккаунт түзүү",
    noAccount: "Аккаунтуңуз жокпу?",
    hasAccount: "Аккаунтуңуз барбы?",
    verifyEmail: "Почтаңызды ырастаңыз",
    verificationSent: "Ырастоо коду электрондук почтаңызга жөнөтүлдү.",
    verificationCode: "Каттагы код",
    verify: "Ырастоо",
    resendCode: "Кодду кайра жөнөтүү",
    loading: "Жүктөлүүдө…",
    hello: "Кайра кош келиңиз",
    yourJourney: "Менин жолум",
    approvedHours: "Ырасталган сааттар",
    pendingHours: "Текшерүүдө",
    upcoming: "Алдыдагы",
    nextEvent: "Жакынкы иш-чара",
    noUpcoming: "Сиз азырынча иш-чараларга катталган жоксуз.",
    exploreEvents: "Иш-чара табуу",
    events: "Иш-чаралар",
    eventsIntro: "Убакытты пайдалуу өткөрүңүз.",
    searchEvents: "Иш-чараларды издөө",
    noEvents: "Азырынча жарыяланган иш-чара жок.",
    event: "Иш-чара",
    eventDetails: "Иш-чара тууралуу",
    register: "Катталуу",
    cancelRegistration: "Каттоону жокко чыгаруу",
    registrationDone: "Иш-чарага катталдыңыз.",
    registrationCancelled: "Каттоо жокко чыгарылды.",
    eventFull: "Бош орун калган жок",
    eventClosed: "Каттоо жабылды",
    location: "Жайгашкан жер",
    capacity: "Катышуучулар",
    hours: "Сааттар",
    hoursIntro: "Кошкон салымыңызды каттап туруңуз.",
    logHours: "Саат кошуу",
    description: "Эмне кылдыңыз?",
    hoursAmount: "Саат саны",
    submitHours: "Текшерүүгө жөнөтүү",
    hoursSubmitted: "Сааттар текшерүүгө жөнөтүлдү.",
    hoursEmpty: "Азырынча жазуулар жок.",
    statusPending: "Текшерүүдө",
    statusApproved: "Ырасталды",
    statusRejected: "Кабыл алынган жок",
    profile: "Профиль",
    profileIntro: "Маалыматыңыз жана жөндөөлөр.",
    displayName: "Аты",
    city: "Шаар",
    role: "Роль",
    roleVolunteer: "Ыктыярчы",
    roleMentor: "Насаатчы",
    roleCoordinator: "Координатор",
    roleModerator: "Модератор",
    roleAdministrator: "Администратор",
    preferences: "Жөндөөлөр",
    language: "Тил",
    theme: "Тема",
    light: "Жарык",
    dark: "Караңгы",
    save: "Сактоо",
    profileSaved: "Профиль сакталды.",
    notifications: "Билдирмелер",
    notificationsEmpty: "Жаңы билдирмелер жок.",
    signOut: "Аккаунттан чыгуу",
    retry: "Кайра аракет кылуу",
    serverError: "Маалыматты жүктөө мүмкүн болгон жок. Байланышты текшерип, кайра аракет кылыңыз.",
    tryAgain: "Ката кетти. Кайра аракет кылыңыз.",
    invalidHours: "0,25тен 24 саатка чейин көрсөтүп, ишти кыскача сүрөттөп бериңиз.",
    passwordTooShort: "Сырсөз кеминде 8 белгиден турушу керек.",
    genericAuthError: "Кирүү мүмкүн болгон жок. Маалыматты текшерип, кайра аракет кылыңыз.",
    codeError: "Кодду ырастоо мүмкүн болгон жок. Текшерип, кайра аракет кылыңыз.",
    signInToJoin: "Катталуу үчүн аккаунтка кириңиз.",
    sendCode: "Жаңы код алуу",
    projects: "Долбоорлор",
    partners: "Өнөктөштөр",
    reports: "Отчёттор",
    emptyProjects: "Долбоорлор жарыялангандан кийин бул жерде көрсөтүлөт.",
  },
} as const;

type TranslationKey = keyof typeof copy.ru;

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const LANGUAGE_STORAGE_KEY = "spark-up-language";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("ru");

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((saved) => {
        if (active && (saved === "ru" || saved === "ky")) {
          setLanguageState(saved);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: (key: TranslationKey) => copy[language][key],
    }),
    [language, setLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider.");
  return context;
}

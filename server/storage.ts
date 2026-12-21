import {
  type User,
  type InsertUser,
  type Event,
  type InsertEvent,
  type Banner,
  type InsertBanner,
  type Transaction,
  type InsertTransaction,
  type Winner,
  type InsertWinner,
  type Video,
  type InsertVideo,
  type Partner,
  type InsertPartner,
  type HowItWorks,
  type InsertHowItWorks,
  type Bank,
  type InsertBank,
  type AppSetting,
  type InsertAppSetting,
  type FooterSetting,
  type InsertFooterSetting,
  type IpWhitelist,
  type InsertIpWhitelist,
  type PaymentMethod,
  type InsertPaymentMethod,
  type Page,
  type InsertPage,
  type AdminUser,
  type InsertAdminUser,
  type ManualWinnerHistory,
  type InsertManualWinnerHistory,
} from "@shared/schema";

export interface IStorage {
  // Admin Users
  getAdminUser(id: string): Promise<AdminUser | undefined>;
  getAdminUserByUsername(username: string): Promise<AdminUser | undefined>;
  getAllAdminUsers(): Promise<AdminUser[]>;
  createAdminUser(user: InsertAdminUser): Promise<AdminUser>;
  updateAdminUser(id: string, user: Partial<InsertAdminUser>): Promise<AdminUser | undefined>;
  deleteAdminUser(id: string): Promise<boolean>;

  // Users
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  getUserByPhoneNumber(phoneNumber: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updateData: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;

  // Events
  getEvent(id: string): Promise<Event | undefined>;
  getAllEvents(): Promise<Event[]>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: string, event: Partial<InsertEvent>): Promise<Event | undefined>;
  incrementEventTickets(eventId: string, count?: number): Promise<void>;
  deleteEvent(id: string): Promise<boolean>;

  // Banners
  getAllBanners(): Promise<Banner[]>;
  createBanner(banner: InsertBanner): Promise<Banner>;
  deleteBanner(id: string): Promise<boolean>;

  // Transactions
  getAllTransactions(): Promise<Transaction[]>;
  getTransactionsByUserId(userId: string): Promise<Transaction[]>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  getTransactionByPaymentId(paymentId: string): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: string, data: Partial<InsertTransaction>): Promise<Transaction | undefined>;
  deleteTransaction(id: string): Promise<boolean>;

  // Winners
  getAllWinners(): Promise<Winner[]>;
  createWinner(winner: InsertWinner): Promise<Winner>;
  deleteWinner(id: string): Promise<boolean>;

  // Videos
  getAllVideos(): Promise<Video[]>;
  getVideoById(id: string): Promise<Video | null>;
  getHomepageVideos(): Promise<Video[]>;
  createVideo(video: InsertVideo): Promise<Video>;
  updateVideo(id: string, video: Partial<InsertVideo>): Promise<Video | null>;
  deleteVideo(id: string): Promise<boolean>;

  // Partners
  getAllPartners(): Promise<Partner[]>;
  createPartner(partner: InsertPartner): Promise<Partner>;
  updatePartner(id: string, partner: Partial<InsertPartner>): Promise<Partner | undefined>;
  deletePartner(id: string): Promise<boolean>;

  // How It Works
  getAllHowItWorks(): Promise<HowItWorks[]>;
  createHowItWorks(item: InsertHowItWorks): Promise<HowItWorks>;
  updateHowItWorks(id: string, item: Partial<InsertHowItWorks>): Promise<HowItWorks | undefined>;
  deleteHowItWorks(id: string): Promise<boolean>;

  // Banks
  getAllBanks(): Promise<Bank[]>;
  createBank(bank: InsertBank): Promise<Bank>;
  updateBank(id: string, bank: Partial<InsertBank>): Promise<Bank | undefined>;
  deleteBank(id: string): Promise<boolean>;

  // App Settings
  getAllSettings(): Promise<AppSetting[]>;
  getSetting(key: string): Promise<AppSetting | undefined>;
  updateSettings(settings: { key: string; value: string }[]): Promise<void>;

  // Footer Settings
  getAllFooterSettings(): Promise<FooterSetting[]>;
  updateFooterSettings(settings: { key: string; value: string }[]): Promise<void>;

  // IP Whitelist
  getAllIpWhitelist(): Promise<IpWhitelist[]>;
  createIpWhitelist(ip: InsertIpWhitelist): Promise<IpWhitelist>;
  deleteIpWhitelist(id: string): Promise<boolean>;

  // Payment Methods
  getAllPaymentMethods(): Promise<PaymentMethod[]>;
  createPaymentMethod(method: InsertPaymentMethod): Promise<PaymentMethod>;
  updatePaymentMethod(id: string, method: Partial<InsertPaymentMethod>): Promise<PaymentMethod | undefined>;
  deletePaymentMethod(id: string): Promise<boolean>;

  // Pages
  getAllPages(): Promise<Page[]>;
  getPageBySlug(slug: string): Promise<Page | undefined>;
  createPage(page: InsertPage): Promise<Page>;
  updatePage(id: string, page: Partial<InsertPage>): Promise<Page | undefined>;
  deletePage(id: string): Promise<boolean>;

  // Manual Winner History
  getAllManualWinnerHistory(): Promise<ManualWinnerHistory[]>;
  createManualWinnerHistory(entry: InsertManualWinnerHistory): Promise<ManualWinnerHistory>;
  bulkCreateManualWinnerHistory(entries: InsertManualWinnerHistory[]): Promise<ManualWinnerHistory[]>;
  updateManualWinnerHistory(id: string, entry: Partial<InsertManualWinnerHistory>): Promise<ManualWinnerHistory | undefined>;
  deleteManualWinnerHistory(id: string): Promise<boolean>;
  deleteAllManualWinnerHistory(): Promise<number>;
}

// DatabaseStorage is the runtime storage adapter. The obsolete, incomplete
// in-memory adapter has been removed rather than pretending to implement IStorage.
import { DatabaseStorage } from "./db-storage";
export const storage = new DatabaseStorage();

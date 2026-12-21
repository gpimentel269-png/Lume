import { pgTable, serial, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(), // student | teacher
  course: text("course").default("Desenvolvimento de Sistemas"),
  className: text("class_name").default("2º Ano A"),
  avatarColor: text("avatar_color").default("#7C3AED"),
  whatsappNumber: text("whatsapp_number").default(""),
  whatsappEnabled: boolean("whatsapp_enabled").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  discipline: text("discipline").notNull(),
  className: text("class_name").notNull().default("2º Ano A"),
  teacherName: text("teacher_name").notNull().default("Prof. Ricardo Almeida"),
  teacherId: integer("teacher_id"),
  publishDate: timestamp("publish_date").notNull().defaultNow(),
  dueDate: timestamp("due_date").notNull(),
  type: text("type").notNull().default("trabalho"), // prova, trabalho, exercicio, projeto, leitura
  priority: text("priority").notNull().default("media"), // alta, media, baixa
  status: text("status").notNull().default("pendente"), // pendente, concluida, atrasada
  points: integer("points").default(10),
  createdAt: timestamp("created_at").defaultNow(),
});

export const activitySteps = pgTable("activity_steps", {
  id: serial("id").primaryKey(),
  activityId: integer("activity_id").notNull(),
  title: text("title").notNull(),
  dueDate: text("due_date").default(""), // YYYY-MM-DD optional target date for milestone
  done: boolean("done").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const studyPlans = pgTable("study_plans", {
  id: serial("id").primaryKey(),
  userEmail: text("user_email").notNull().default("ana@senai.edu.br"),
  activityId: integer("activity_id"),
  title: text("title").notNull(),
  discipline: text("discipline").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  time: text("time").notNull().default("19:00"),
  duration: integer("duration").default(50), // minutes
  type: text("type").notNull().default("Estudo"),
  done: boolean("done").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const reminders = pgTable("reminders", {
  id: serial("id").primaryKey(),
  userEmail: text("user_email").notNull().default("ana@senai.edu.br"),
  activityId: integer("activity_id"),
  title: text("title").notNull(),
  remindAt: text("remind_at").notNull(), // YYYY-MM-DDTHH:mm
  leadTime: text("lead_time").notNull().default("24h antes"),
  channel: text("channel").notNull().default("app"), // app | whatsapp_future | both
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  category: text("category").notNull(), // prazo_proximo | nova_atividade | alteracao_prazo | lembrete | concentracao
  title: text("title").notNull(),
  message: text("message").notNull(),
  targetRole: text("target_role").notNull().default("all"), // all | student | teacher
  className: text("class_name").notNull().default("2º Ano A"),
  activityId: integer("activity_id"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const checkins = pgTable("checkins", {
  id: serial("id").primaryKey(),
  userEmail: text("user_email").notNull(),
  mood: text("mood").notNull(),
  energy: integer("energy").default(7),
  date: text("date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

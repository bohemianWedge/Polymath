import { db } from "./client";
import { contexts, goals, tasks } from "./schema";
import { eq } from "drizzle-orm";
import { cuid } from "@/lib/utils";
import { initDb } from "./init";

initDb();

// Refuse to seed if non-Inbox data already exists.
const existing = db
  .select()
  .from(contexts)
  .where(eq(contexts.isInbox, false))
  .all();

if (existing.length > 0) {
  // eslint-disable-next-line no-console
  console.log("[polymath] existing user data detected, skipping demo seed.");
  process.exit(0);
}

const inbox = db
  .select()
  .from(contexts)
  .where(eq(contexts.isInbox, true))
  .get();
if (!inbox) throw new Error("Inbox missing");

const ctxs = [
  { id: cuid(), name: "La Passerelle", color: "#D85A30", position: 1 },
  { id: cuid(), name: "42 AI", color: "#7C3AED", position: 2 },
  { id: cuid(), name: "Sport", color: "#10B981", position: 3 },
  { id: cuid(), name: "Freelance", color: "#0EA5E9", position: 4 },
  { id: cuid(), name: "Lecture", color: "#EAB308", position: 5 },
  { id: cuid(), name: "Perso", color: "#EC4899", position: 6 },
];

db.insert(contexts)
  .values(
    ctxs.map((c) => ({
      ...c,
      isArchived: false,
      isInbox: false,
    }))
  )
  .run();

const [passerelle, fortyTwo, sport, freelance, lecture] = ctxs;

const inOneMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

const g1 = cuid();
const g2 = cuid();
const g3 = cuid();
const g4 = cuid();
const g5 = cuid();

db.insert(goals)
  .values([
    {
      id: g1,
      contextId: passerelle.id,
      title: "30 élèves inscrits",
      type: "quantitative",
      targetValue: 30,
      currentValue: 12,
      deadline: inOneMonth,
      status: "active",
    },
    {
      id: g2,
      contextId: passerelle.id,
      title: "Lancer le site v2",
      type: "binary",
      status: "achieved",
      achievedAt: new Date(),
    },
    {
      id: g3,
      contextId: fortyTwo.id,
      title: "Terminer module RAG",
      type: "quantitative",
      targetValue: 8,
      currentValue: 6,
      status: "active",
    },
    {
      id: g4,
      contextId: sport.id,
      title: "100 séances 2026",
      type: "quantitative",
      targetValue: 100,
      currentValue: 38,
      status: "active",
    },
    {
      id: g5,
      contextId: lecture.id,
      title: "24 livres en 2026",
      type: "quantitative",
      targetValue: 24,
      currentValue: 7,
      status: "active",
    },
    {
      id: cuid(),
      contextId: fortyTwo.id,
      title: "Rendre le projet final",
      type: "binary",
      deadline: yesterday,
      status: "active",
    },
    {
      id: cuid(),
      contextId: freelance.id,
      title: "CA Q2 : 15k€",
      type: "quantitative",
      targetValue: 15000,
      currentValue: 9400,
      status: "active",
    },
  ])
  .run();

const taskRows = [
  // Inbox
  [inbox.id, null, "Trier les notes prises pendant la conf Vivatech"],
  [inbox.id, null, "Rappeler l'assurance pour le contrat habitation"],
  [inbox.id, null, "Lire l'article sur les Server Actions"],

  // Passerelle
  [passerelle.id, null, "Préparer la trame de l'atelier découverte"],
  [
    passerelle.id,
    g1,
    "Relancer les 3 partenaires sur la convention 2026",
  ],
  [passerelle.id, null, "Valider le budget Q3 avec Laura"],
  [passerelle.id, null, "Réécrire la page « notre méthode »"],
  [passerelle.id, null, "Envoyer la facture mai à l'OPCO"],

  // 42 AI
  [fortyTwo.id, g3, "Lire le papier « Self-RAG »"],
  [fortyTwo.id, g3, "Finir l'exo embeddings hybrides"],
  [fortyTwo.id, null, "Préparer questions pour l'oral de soutenance"],
  [fortyTwo.id, null, "Migrer le notebook vers Drizzle"],

  // Sport
  [sport.id, g4, "Séance jambes mercredi soir"],
  [sport.id, null, "Tester la nouvelle paire pour la sortie longue"],
  [sport.id, null, "Prendre RDV ostéo"],

  // Freelance
  [freelance.id, null, "Envoyer devis refonte appli Noé"],
  [freelance.id, null, "Sprint review client Marlow vendredi"],
  [freelance.id, null, "Compta — déclarer URSSAF du mois"],
  [freelance.id, null, "Mettre à jour le portfolio"],

  // Lecture
  [lecture.id, g5, "Finir « The Mom Test »"],
  [lecture.id, g5, "Commander « Ultralearning »"],

  // Perso
  [ctxs[5].id, null, "Réserver le train pour le week-end à Lyon"],
  [ctxs[5].id, null, "Anniversaire de papa — choisir le cadeau"],
  [ctxs[5].id, null, "Changer les ampoules du salon"],
] as const;

db.insert(tasks)
  .values(
    taskRows.map(([contextId, goalId, title], i) => ({
      id: cuid(),
      contextId,
      goalId,
      title,
      status: "todo" as const,
      position: i,
    }))
  )
  .run();

// eslint-disable-next-line no-console
console.log(
  `[polymath] seeded ${ctxs.length} contexts, 7 goals, ${taskRows.length} tasks.`
);
process.exit(0);

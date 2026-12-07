import bcrypt from "bcryptjs";
import { PrismaClient, PromoLevel } from "@prisma/client";

const prisma = new PrismaClient();

const MASTER_BQ_M2_STUDENTS = [
  { cne: "BJ482133", lastName: "AARCH", firstName: "Asmaa", email: "aarchasmaa@gmail.com", phone: "0657558940", institution: "FST Mohammedia", promo: PromoLevel.M2 },
  { cne: "R14109386", lastName: "ADDAY", firstName: "Amira", email: "amira.adday@gmail.com", phone: "0626153356", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R130137208", lastName: "ARRACHI", firstName: "Chorouq", email: "chorouqarrachi0987@gmail.com", phone: "0780555919", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "K131813272", lastName: "BARRHOUTE", firstName: "Imane", email: "imanebarrhoute@gmail.com", phone: "0633009498", institution: "EST Sidi Bennour", promo: PromoLevel.M2 },
  { cne: "B18220339", lastName: "BELHANE", firstName: "Rania", email: "raniabelhane09@gmail.com", phone: "0778903471", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "F137179206", lastName: "CHARKAOUI", firstName: "Youssef", email: "youssefcharkaoui05@gmail.com", phone: "0634493111", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "L13631454", lastName: "EL ARBAOUI", firstName: "Fatima Ezzahra", email: "fatimaezzahraelarbaoui71@gmail.com", phone: "0713332575", institution: "EST Fquih Ben Salah", promo: PromoLevel.M2 },
  { cne: "R130075327", lastName: "EL BORKI EL IDRISSI", firstName: "Aya", email: "elborkiaya04@gmail.com", phone: "0766737042", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R120048737", lastName: "EL BOUDRARI", firstName: "Islam", email: "islamelboudrari@gmail.com", phone: "0637509652", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "L130071154", lastName: "EL GHARRAS", firstName: "Nawal", email: "elgharrasnawal@gmail.com", phone: "0706161201", institution: "EST Fquih Ben Salah", promo: PromoLevel.M2 },
  { cne: "M132271770", lastName: "EL QATI", firstName: "Ilyas", email: "ilyaslqati@gmail.com", phone: "0696102837", institution: "EST Kénitra", promo: PromoLevel.M2 },
  { cne: "R131095313", lastName: "ELFALAKI", firstName: "Elmehdi", email: "elfalakielmehdi@gmail.com", phone: "0670574789", institution: "EST Fquih Ben Salah", promo: PromoLevel.M2 },
  { cne: "R130165393", lastName: "ELKIHEL", firstName: "Mohammed", email: "kihelmohammed189@gmail.com", phone: "0625345737", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R138308934", lastName: "ESSAOUARI", firstName: "Basma", email: "bassmaessouari@gmail.com", phone: "0644303298", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "G137828441", lastName: "ETTAHERY", firstName: "Tasnim", email: "tasnimmed5@gmail.com", phone: "0773384524", institution: "FST Mohammedia", promo: PromoLevel.M2 },
  { cne: "R149167828", lastName: "FADLI", firstName: "Safae", email: "fadlisafaa6@gmail.com", phone: "0681020371", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R136609900", lastName: "GHAFOUNE", firstName: "Asmaa", email: "asmaaghafoune15@gmail.com", phone: "0656920769", institution: "FST Mohammedia", promo: PromoLevel.M2 },
  { cne: "R143087978", lastName: "HAMDOUNI", firstName: "Aya", email: "ahamdouni013@gmail.com", phone: "0777272375", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R138728926", lastName: "KHAMES", firstName: "Anas", email: "anaskhames458@gmail.com", phone: "0608165421", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "D13050645", lastName: "MASTOUR", firstName: "Aymane", email: "ayberrah@gmail.com", phone: "0704956179", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R137318778", lastName: "MOUSSADEQ", firstName: "Yassine", email: "moussadeqyassine823@gmail.com", phone: "0622230360", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R135296898", lastName: "MOUTAOUIL", firstName: "Imane", email: "etuimane.etu@gmail.com", phone: "0654268623", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R139568475", lastName: "OMARI", firstName: "Assia", email: "assiaomari00@gmail.com", phone: "0694443376", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R131764195", lastName: "OUADI", firstName: "Basma", email: "basmaouadi3@gmail.com", phone: "0694791752", institution: "ENS Casablanca", promo: PromoLevel.M2 },
  { cne: "R123559690", lastName: "OUHSSAINE", firstName: "Asmaa", email: "ouhssaineassmaa@gmail.com", phone: "0649282549", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R130849393", lastName: "RADDACH", firstName: "Othmane", email: "othmaneraddach03@gmail.com", phone: "0631648548", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R131343780", lastName: "RAHIMI", firstName: "Imane", email: "rahimiimane3@gmail.com", phone: "0674199446", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "X221070019", lastName: "RAKOTOZANANY", firstName: "Mamy Nathanaelle", email: "nathanaelle.rakotozanany@gmail.com", phone: "0694789105", institution: "FST Gueliz Marrakech", promo: PromoLevel.M2 },
  { cne: "R132848256", lastName: "SALIM", firstName: "Sara", email: "you.salim64@gmail.com", phone: "0772201988", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
  { cne: "R130364452", lastName: "ZOUBAIR", firstName: "Chaimaa", email: "zoubairchaimaa1234@gmail.com", phone: "0771361909", institution: "FSBM Casablanca", promo: PromoLevel.M2 },
];

const MASTER_BQ_M1_STUDENTS = [
  { cne: "R145057178", apogee: null, lastName: "AHBABOU", firstName: "Hiba", email: "hibaahbabou644@gmail.com", phone: "0677227237", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R146027284", apogee: null, lastName: "AIT SALEM", firstName: "Salma", email: "salmasalem243@gmail.com", phone: "0649729228", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R148016010", apogee: null, lastName: "AITAALLA", firstName: "Kanza", email: "kanzaitalla@gmail.com", phone: "0698072035", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "BE942937", apogee: null, lastName: "BARKA", firstName: "Amina", email: "aminabarkabac@gmail.com", phone: "0621062663", institution: "FST Mohammedia", promo: PromoLevel.M1 },
  { cne: "22506179", apogee: "22506179", lastName: "BOURZGUI", firstName: "Ghita", email: "ghitabourzgui04@gmail.com", phone: "0627013453", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R130358106", apogee: null, lastName: "BOUSSEDRA", firstName: "Sara", email: "boussedrasara8@gmail.com", phone: "0703561078", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R143079786", apogee: null, lastName: "ELBITAR", firstName: "Hiba", email: "hibaelbitar14@gmail.com", phone: "0687327883", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R137299931", apogee: null, lastName: "ELFATIMI", firstName: "Khadija", email: "khadijaelfatimi2005@gmail.com", phone: "0764081026", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R139399233", apogee: null, lastName: "ELGHAZI", firstName: "Oumaima", email: "elghazioumaima120@gmail.com", phone: "0704225475", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "2422403832", apogee: "2422403832", lastName: "ELYACOUBI", firstName: "Meriem", email: "elyacoubimeriem@yahoo.fr", phone: "0661070107", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "K130024224", apogee: null, lastName: "FARI", firstName: "Ahlam", email: "fariahlam745@gmail.com", phone: "0628423570", institution: "FST Mohammedia", promo: PromoLevel.M1 },
  { cne: "R137396214", apogee: null, lastName: "HOUSNY", firstName: "Zaineb", email: "housnyzaineb2004@gmail.com", phone: "0770261766", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R133801408", apogee: null, lastName: "JHABLI", firstName: "Chaimaa", email: "chaimaajhabli2@gmail.com", phone: "0703803619", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R145091118", apogee: null, lastName: "LAMSAIM", firstName: "Moad", email: "lamsaimmoad@gmail.com", phone: "0657353060", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "D134382561", apogee: null, lastName: "LANTIR", firstName: "Ikram", email: "lantirikram31@gmail.com", phone: "0694237386", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R149121685", apogee: null, lastName: "LOURIDI", firstName: "Imane", email: "imanelouridi52@gmail.com", phone: "0719014334", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "F179180960", apogee: null, lastName: "M HAMDI", firstName: "Nassib", email: "nassibmhamdi323@gmail.com", phone: "0617689933", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "K144024996", apogee: null, lastName: "MANAOUANE", firstName: "Khaoula", email: "manakhaoula1@gmail.com", phone: "0604133673", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R135697015", apogee: null, lastName: "MOURAHIB", firstName: "Marwa", email: "mourahibmarwa1@gmail.com", phone: "0693108114", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "G137518395", apogee: null, lastName: "MOUSTALIH", firstName: "Rihab", email: "moustalih.rihab@gmail.com", phone: "0653399965", institution: "ISSS Settat", promo: PromoLevel.M1 },
  { cne: "R132461899", apogee: null, lastName: "MOUTACHAKKIR", firstName: "Youness", email: "younessemoutachakkir@gmail.com", phone: "0698326587", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R130155575", apogee: null, lastName: "MOUTAWAKIL", firstName: "Fatima Zahra", email: "moutawakilfatimazahra25@gmail.com", phone: "0645677166", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R134463646", apogee: null, lastName: "NASSERALLAH", firstName: "Chaimae", email: "chaimaenassrallah1@gmail.com", phone: "0630907806", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R131446777", apogee: null, lastName: "QUAMAR", firstName: "Imane", email: "imanequamar04@gmail.com", phone: "0695206410", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R110174718", apogee: null, lastName: "ROUCHAIDI", firstName: "Abdessamad", email: "abdessamadrouchaidi61@gmail.com", phone: "0638856297", institution: "ISPITS", promo: PromoLevel.M1 },
  { cne: "R110037997", apogee: null, lastName: "SATOUR", firstName: "Halima", email: "halimasatour82@gmail.com", phone: "0621609656", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R134491242", apogee: null, lastName: "TAOUFIQ", firstName: "Wissal", email: "wissaltaoufiq476@gmail.com", phone: "0632226780", institution: "FS Aïn Chock Casablanca", promo: PromoLevel.M1 },
  { cne: "R130071531", apogee: null, lastName: "TOURABI", firstName: "Douaa", email: "douaatourabi75@gmail.com", phone: "0624306622", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
  { cne: "R110018627", apogee: null, lastName: "ZAHNI", firstName: "Loubna", email: "zahniloubna57@gmail.com", phone: "0617915841", institution: "FS Santé Mundiapolis", promo: PromoLevel.M1 },
  { cne: "22500930", apogee: "22500930", lastName: "ZIKER", firstName: "Ayman", email: "ayman6zikere@gmail.com", phone: "0649485123", institution: "FSBM Casablanca", promo: PromoLevel.M1 },
];

const PROFESSORS = [
  { key: "lebrazi", email: "lebrazi@master-bq.ma", name: "Pr. Lebrazi H." },
  { key: "tanane", email: "tanane@master-bq.ma", name: "Pr. Tanane O." },
  { key: "serghat", email: "serghat@master-bq.ma", name: "Pr. Serghat S." },
  { key: "rahim", email: "rahim@master-bq.ma", name: "Pr. Rahim" },
  { key: "bennani", email: "bennani@master-bq.ma", name: "Pr. Bennani" },
  { key: "adlouni", email: "adlouni@master-bq.ma", name: "Pr. Adlouni" },
  { key: "bouqdayr", email: "bouqdayr@master-bq.ma", name: "Pr. Bouqdayr" },
  { key: "mohtadi", email: "mohtadi@master-bq.ma", name: "Pr. Mohtadi K." },
  { key: "bouzoubaa", email: "bouzoubaa@master-bq.ma", name: "Pr. Bouzoubaa H." },
  { key: "kettani", email: "kettani@master-bq.ma", name: "Pr. Kettani A." },
] as const;

const OFFICIAL_MODULES = [
  // M1 — S1 (Promo 21)
  {
    code: "S1-M1",
    name: "Bonnes Pratiques de Fabrication (BPF) et Bonnes Pratiques d'Hygiène (BPH) : Secteurs alimentaire et pharmaceutique",
    semester: "S1",
    promo: PromoLevel.M1,
    profKey: "bennani",
  },
  {
    code: "S1-M2",
    name: "Biochimie appliquée 1 : Protéines et relation structure activité",
    semester: "S1",
    promo: PromoLevel.M1,
    profKey: "lebrazi",
  },
  {
    code: "S1-M3",
    name: "Biochimie appliquée 2 : Lipides et Glucides industriels",
    semester: "S1",
    promo: PromoLevel.M1,
    profKey: "adlouni",
  },
  {
    code: "S1-M4",
    name: "Outil qualité, résolution des problèmes et maîtrise statistiques des procédés",
    semester: "S1",
    promo: PromoLevel.M1,
    profKey: "tanane",
  },
  {
    code: "S1-M6",
    name: "Nutrition Humaine et Santé",
    semester: "S1",
    promo: PromoLevel.M1,
    profKey: "rahim",
  },
  {
    code: "S1-M7",
    name: "Langue Étrangère : Anglais",
    semester: "S1",
    promo: PromoLevel.M1,
    profKey: "rahim",
  },
  {
    code: "S1-M8",
    name: "Intelligence Artificielle",
    semester: "S1",
    promo: PromoLevel.M1,
    profKey: "bouqdayr",
  },
  // M2 — S3 (Promo 20)
  {
    code: "S3-M1",
    name: "Développement Durable et Changement climatique : ISO 14001 – ISO 50001, ISO 26000",
    semester: "S3",
    promo: PromoLevel.M2,
    profKey: "lebrazi",
  },
  {
    code: "S3-M2",
    name: "Industrie Cosmétique et ISO 22716",
    semester: "S3",
    promo: PromoLevel.M2,
    profKey: "mohtadi",
  },
  {
    code: "S3-M3",
    name: "Mycotoxines et Sécurité alimentaire",
    semester: "S3",
    promo: PromoLevel.M2,
    profKey: "serghat",
  },
  {
    code: "S3-M4",
    name: "Toxicologie",
    semester: "S3",
    promo: PromoLevel.M2,
    profKey: "bouzoubaa",
  },
  {
    code: "S3-M5",
    name: "Innovation & Propriété Intellectuelle",
    semester: "S3",
    promo: PromoLevel.M2,
    profKey: "tanane",
  },
  {
    code: "S3-M6",
    name: "Technologie Agroalimentaire : Technologie du sucre",
    semester: "S3",
    promo: PromoLevel.M2,
    profKey: "serghat",
  },
  {
    code: "S3-M7",
    name: "Biotechnologie Agroalimentaire : Technologie Laitière, Fromagère et Produits Carnés",
    semester: "S3",
    promo: PromoLevel.M2,
    profKey: "kettani",
  },
] as const;

async function main() {
  const adminPasswordHash = await bcrypt.hash("MasterBQ2026!", 12);
  const profPasswordHash = await bcrypt.hash("ProfBQ2026!", 12);

  await prisma.admin.upsert({
    where: { email: "admin@master-bq.ma" },
    update: { name: "Coordination Master B&Q", role: "ADMIN" },
    create: {
      email: "admin@master-bq.ma",
      name: "Coordination Master B&Q",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });

  const profIdByKey: Record<string, string> = {};
  for (const p of PROFESSORS) {
    const rec = await prisma.admin.upsert({
      where: { email: p.email },
      update: { name: p.name, role: "PROF" },
      create: {
        email: p.email,
        name: p.name,
        passwordHash: profPasswordHash,
        role: "PROF",
      },
    });
    profIdByKey[p.key] = rec.id;
  }

  await prisma.appConfig.upsert({
    where: { id: "default" },
    update: {
      masterTitle: "Master Biotechnologie & Qualité (B&Q) — FSBM Casablanca",
    },
    create: {
      id: "default",
      masterTitle: "Master Biotechnologie & Qualité (B&Q) — FSBM Casablanca",
      masterLogoUrl: "/logos/master-bq.png",
      facultyLogoUrl: "/logos/fsbm.png",
      strictRoster: true,
      maxAbsences: 3,
    },
  });

  for (const student of MASTER_BQ_M2_STUDENTS) {
    await prisma.student.upsert({
      where: { cne: student.cne },
      update: {
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        phone: student.phone,
        institution: student.institution,
        promo: student.promo,
      },
      create: student,
    });
  }

  for (const student of MASTER_BQ_M1_STUDENTS) {
    await prisma.student.upsert({
      where: { cne: student.cne },
      update: {
        apogee: student.apogee,
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        phone: student.phone,
        institution: student.institution,
        promo: student.promo,
      },
      create: student,
    });
  }

  for (const mod of OFFICIAL_MODULES) {
    const professorId = profIdByKey[mod.profKey] ?? null;
    const existing = await prisma.module.findFirst({
      where: { code: mod.code },
    });
    if (existing) {
      await prisma.module.update({
        where: { id: existing.id },
        data: {
          name: mod.name,
          semester: mod.semester,
          promo: mod.promo,
          professorId,
        },
      });
    } else {
      await prisma.module.create({
        data: {
          code: mod.code,
          name: mod.name,
          semester: mod.semester,
          promo: mod.promo,
          professorId,
        },
      });
    }
  }

  console.log(
    `Seed V2 terminée : ${MASTER_BQ_M1_STUDENTS.length} M1 + ${MASTER_BQ_M2_STUDENTS.length} M2 = 60 étudiants, ${PROFESSORS.length} comptes Profs, ${OFFICIAL_MODULES.length} modules officiels.`
  );
  console.log("Compte Coordinateur (ADMIN) : admin@master-bq.ma / MasterBQ2026!");
  console.log("Comptes Enseignants (PROF)  : <nom>@master-bq.ma / ProfBQ2026!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

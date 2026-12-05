import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MASTER_BQ_STUDENTS = [
  { cne: "BJ482133", lastName: "AARCH", firstName: "Asmaa", email: "aarchasmaa@gmail.com", phone: "0657558940", institution: "FST Mohammedia" },
  { cne: "R14109386", lastName: "ADDAY", firstName: "Amira", email: "amira.adday@gmail.com", phone: "0626153356", institution: "FSBM Casablanca" },
  { cne: "R130137208", lastName: "ARRACHI", firstName: "Chorouq", email: "chorouqarrachi0987@gmail.com", phone: "0780555919", institution: "FSBM Casablanca" },
  { cne: "K131813272", lastName: "BARRHOUTE", firstName: "Imane", email: "imanebarrhoute@gmail.com", phone: "0633009498", institution: "EST Sidi Bennour" },
  { cne: "B18220339", lastName: "BELHANE", firstName: "Rania", email: "raniabelhane09@gmail.com", phone: "0778903471", institution: "FSBM Casablanca" },
  { cne: "F137179206", lastName: "CHARKAOUI", firstName: "Youssef", email: "youssefcharkaoui05@gmail.com", phone: "0634493111", institution: "FSBM Casablanca" },
  { cne: "L13631454", lastName: "EL ARBAOUI", firstName: "Fatima Ezzahra", email: "fatimaezzahraelarbaoui71@gmail.com", phone: "0713332575", institution: "EST Fquih Ben Salah" },
  { cne: "R130075327", lastName: "EL BORKI EL IDRISSI", firstName: "Aya", email: "elborkiaya04@gmail.com", phone: "0766737042", institution: "FSBM Casablanca" },
  { cne: "R120048737", lastName: "EL BOUDRARI", firstName: "Islam", email: "islamelboudrari@gmail.com", phone: "0637509652", institution: "FSBM Casablanca" },
  { cne: "L130071154", lastName: "EL GHARRAS", firstName: "Nawal", email: "elgharrasnawal@gmail.com", phone: "0706161201", institution: "EST Fquih Ben Salah" },
  { cne: "M132271770", lastName: "EL QATI", firstName: "Ilyas", email: "ilyaslqati@gmail.com", phone: "0696102837", institution: "EST Kénitra" },
  { cne: "R131095313", lastName: "ELFALAKI", firstName: "Elmehdi", email: "elfalakielmehdi@gmail.com", phone: "0670574789", institution: "EST Fquih Ben Salah" },
  { cne: "R130165393", lastName: "ELKIHEL", firstName: "Mohammed", email: "kihelmohammed189@gmail.com", phone: "0625345737", institution: "FSBM Casablanca" },
  { cne: "R138308934", lastName: "ESSAOUARI", firstName: "Basma", email: "bassmaessouari@gmail.com", phone: "0644303298", institution: "FSBM Casablanca" },
  { cne: "G137828441", lastName: "ETTAHERY", firstName: "Tasnim", email: "tasnimmed5@gmail.com", phone: "0773384524", institution: "FST Mohammedia" },
  { cne: "R149167828", lastName: "FADLI", firstName: "Safae", email: "fadlisafaa6@gmail.com", phone: "0681020371", institution: "FSBM Casablanca" },
  { cne: "R136609900", lastName: "GHAFOUNE", firstName: "Asmaa", email: "asmaaghafoune15@gmail.com", phone: "0656920769", institution: "FST Mohammedia" },
  { cne: "R143087978", lastName: "HAMDOUNI", firstName: "Aya", email: "ahamdouni013@gmail.com", phone: "0777272375", institution: "FSBM Casablanca" },
  { cne: "R138728926", lastName: "KHAMES", firstName: "Anas", email: "anaskhames458@gmail.com", phone: "0608165421", institution: "FSBM Casablanca" },
  { cne: "D13050645", lastName: "MASTOUR", firstName: "Aymane", email: "ayberrah@gmail.com", phone: "0704956179", institution: "FSBM Casablanca" },
  { cne: "R137318778", lastName: "MOUSSADEQ", firstName: "Yassine", email: "moussadeqyassine823@gmail.com", phone: "0622230360", institution: "FSBM Casablanca" },
  { cne: "R135296898", lastName: "MOUTAOUIL", firstName: "Imane", email: "etuimane.etu@gmail.com", phone: "0654268623", institution: "FSBM Casablanca" },
  { cne: "R139568475", lastName: "OMARI", firstName: "Assia", email: "assiaomari00@gmail.com", phone: "0694443376", institution: "FSBM Casablanca" },
  { cne: "R131764195", lastName: "OUADI", firstName: "Basma", email: "basmaouadi3@gmail.com", phone: "0694791752", institution: "ENS Casablanca" },
  { cne: "R123559690", lastName: "OUHSSAINE", firstName: "Asmaa", email: "ouhssaineassmaa@gmail.com", phone: "0649282549", institution: "FSBM Casablanca" },
  { cne: "R130849393", lastName: "RADDACH", firstName: "Othmane", email: "othmaneraddach03@gmail.com", phone: "0631648548", institution: "FSBM Casablanca" },
  { cne: "R131343780", lastName: "RAHIMI", firstName: "Imane", email: "rahimiimane3@gmail.com", phone: "0674199446", institution: "FSBM Casablanca" },
  { cne: "X221070019", lastName: "RAKOTOZANANY", firstName: "Mamy Nathanaelle", email: "nathanaelle.rakotozanany@gmail.com", phone: "0694789105", institution: "FST Gueliz Marrakech" },
  { cne: "R132848256", lastName: "SALIM", firstName: "Sara", email: "you.salim64@gmail.com", phone: "0772201988", institution: "FSBM Casablanca" },
  { cne: "R130364452", lastName: "ZOUBAIR", firstName: "Chaimaa", email: "zoubairchaimaa1234@gmail.com", phone: "0771361909", institution: "FSBM Casablanca" },
];

const STARTER_MODULES = [
  { name: "Biotechnologie Microbienne", code: "M101", semester: "S1" },
  { name: "Management de la Qualité & Normes ISO", code: "M102", semester: "S1" },
  { name: "Bio-informatique & Omiques", code: "M103", semester: "S1" },
];

async function main() {
  const passwordHash = await bcrypt.hash("MasterBQ2026!", 12);

  await prisma.admin.upsert({
    where: { email: "admin@master-bq.ma" },
    update: {},
    create: {
      email: "admin@master-bq.ma",
      name: "Coordination Master B&Q",
      passwordHash,
      role: "ADMIN",
    },
  });

  await prisma.appConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      masterTitle: "Master Biotechnologie & Qualité (B&Q) — Promo 20",
      masterLogoUrl: "/logos/master-bq.png",
      facultyLogoUrl: "/logos/fsbm.png",
      strictRoster: true,
      maxAbsences: 3,
    },
  });

  for (const student of MASTER_BQ_STUDENTS) {
    await prisma.student.upsert({
      where: { cne: student.cne },
      update: {
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        phone: student.phone,
        institution: student.institution,
      },
      create: student,
    });
  }

  const existingModules = await prisma.module.count();
  if (existingModules === 0) {
    for (const m of STARTER_MODULES) {
      await prisma.module.create({ data: m });
    }
  }

  console.log(`Seed terminée : ${MASTER_BQ_STUDENTS.length} étudiants Master B&Q importés.`);
  console.log("Compte Admin : admin@master-bq.ma / MasterBQ2026!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

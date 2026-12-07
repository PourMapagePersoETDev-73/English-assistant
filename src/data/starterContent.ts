import type {
  AccentKey,
  CefrLevel,
  DiagnosticQuestion,
  PlannedSession,
  ReadingGrammarItem,
  SpeakingCategory,
  SpeakingPrompt,
  ThemeId,
  TopicKey,
} from "../types";

export const THEME_OPTIONS: Array<{
  id: ThemeId;
  label: string;
  desc: string;
  canvasSwatch: string;
  accentSwatch: string;
}> = [
  {
    id: "light",
    label: "Clair Studio",
    desc: "Fond lumineux, bleu cobalt",
    canvasSwatch: "#F4F6FA",
    accentSwatch: "#2563EB",
  },
  {
    id: "dark",
    label: "Nuit Focus",
    desc: "Mode sombre confortable le soir",
    canvasSwatch: "#090E1A",
    accentSwatch: "#3B82F6",
  },
  {
    id: "warm",
    label: "Campus Sauge",
    desc: "Papier chaud, vert forêt doux",
    canvasSwatch: "#F7F4EE",
    accentSwatch: "#0F766E",
  },
  {
    id: "indigo",
    label: "Atelier Indigo",
    desc: "Contraste net, indigo profond",
    canvasSwatch: "#F2F3FA",
    accentSwatch: "#4F46E5",
  },
];

export const ACCENT_OPTIONS: Array<{
  key: AccentKey;
  label: string;
  shortLabel: string;
  watchpointFr: string;
}> = [
  {
    key: "mixed_in_us",
    label: "Duo US + Indien",
    shortLabel: "US + IN",
    watchpointFr:
      "Très courant en IT : d'un côté le 't' adouci américain ('better' ≈ 'bedder'), de l'autre le débit rapide et les 't/d' appuyés indiens.",
  },
  {
    key: "in",
    label: "Anglais Indien (IN)",
    shortLabel: "Indien",
    watchpointFr:
      "Rythme rapide et régulier, 'v' et 'w' parfois proches, et intonation qui monte en fin de phrase.",
  },
  {
    key: "au",
    label: "Anglais Australien (AU)",
    shortLabel: "Australien",
    watchpointFr:
      "Voyelles très ouvertes ('today' sonne proche de 'to-die'), 'r' final avalé et phrases qui montent légèrement à la fin.",
  },
  {
    key: "us",
    label: "Anglais Américain (US)",
    shortLabel: "Américain",
    watchpointFr:
      "'R' très prononcé, mots collés à l'oral ('gonna', 'wanna', 'gotta') et débit fluide.",
  },
  {
    key: "uk",
    label: "Anglais Britannique (UK)",
    shortLabel: "Britannique",
    watchpointFr:
      "Les 'r' en fin de syllabe disparaissent ('quarter'), les 't' sont secs, et les critiques restent très polies ('not ideal' = gros souci).",
  },
  {
    key: "mixed_uk_au",
    label: "Duo Britannique + Australien",
    shortLabel: "UK + AU",
    watchpointFr:
      "Grand classique TOEIC : deux accents proches mais avec des voyelles et expressions différentes.",
  },
];

export const TOPIC_OPTIONS: Array<{ key: TopicKey; label: string }> = [
  { key: "software", label: "Logiciel & Cloud" },
  { key: "industry", label: "Industrie & Usine" },
  { key: "energy", label: "Énergie & Terrain" },
  { key: "client", label: "Client & SLA" },
  { key: "office", label: "Logistique TOEIC" },
  { key: "ai_data", label: "IA & Data" },
  { key: "mobility", label: "Auto & Aéro" },
  { key: "cyber", label: "Cybersécurité" },
  { key: "product", label: "Produit & Roadmap" },
  { key: "procurement", label: "Achats & Fournisseurs" },
];

export const LISTENING_PROPOSALS: Array<{
  id: string;
  title: string;
  subtitleFr: string;
  accent: AccentKey;
  topic: TopicKey;
}> = [
  {
    id: "prop-1",
    title: "Stand-up déploiement API (San Francisco ↔ Bengaluru)",
    subtitleFr: "Travailler les corrections de planning à l'oral",
    accent: "mixed_in_us",
    topic: "software",
  },
  {
    id: "prop-2",
    title: "Revue de tolérance pièce usine",
    subtitleFr: "Chiffres, cotes et annulations de dernière minute",
    accent: "in",
    topic: "industry",
  },
  {
    id: "prop-3",
    title: "Inspection batterie & terrain (Melbourne)",
    subtitleFr: "Voyelles australiennes et consignes de sécurité",
    accent: "au",
    topic: "energy",
  },
  {
    id: "prop-4",
    title: "Escalade SLA & sous-entendus polis",
    subtitleFr: "Décoder les refus diplomatiques britanniques",
    accent: "mixed_uk_au",
    topic: "client",
  },
  {
    id: "prop-5",
    title: "Incident sécurité & audit d'accès",
    subtitleFr: "Vocabulaire cyber + réactions rapides",
    accent: "us",
    topic: "cyber",
  },
  {
    id: "prop-6",
    title: "Négociation délai fournisseur & douanes",
    subtitleFr: "Classique TOEIC achats / logistique",
    accent: "uk",
    topic: "procurement",
  },
  {
    id: "prop-7",
    title: "Dérive modèle IA & coûts d'inférence",
    subtitleFr: "Échange technique Data / Cloud multi-accents",
    accent: "mixed_in_us",
    topic: "ai_data",
  },
  {
    id: "prop-8",
    title: "Essais avionique / recharge véhicule",
    subtitleFr: "Compte-rendu de test avec chiffres piégeux",
    accent: "au",
    topic: "mobility",
  },
];

export const STARTER_DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  {
    cefr: "B1",
    skillTag: "Temps & Durée",
    sentence:
      "Our robotics lab ______ these temperature sensors for more than three years without any calibration issue.",
    options: ["uses", "is using", "has been using", "used"],
    correctIndex: 2,
    explanationFr:
      "En clair : quand une action a commencé dans le passé et continue encore aujourd'hui ('for 3 years' = depuis 3 ans), on utilise 'have / has been + -ing' (ou 'has used'), jamais le présent simple.",
    grammarRuleFr:
      "Règle : Present Perfect Continuous (have/has been + V-ing) obligatoire pour une action commencée dans le passé qui perdure jusqu'au présent avec le marqueur de durée 'for'.",
  },
  {
    cefr: "B1",
    skillTag: "Petit mot piège",
    sentence:
      "The release date of the firmware update depends ______ the results of tomorrow's safety review.",
    options: ["of", "on", "from", "to"],
    correctIndex: 1,
    explanationFr:
      "En français on dit 'dépendre de', donc on est tenté par 'of'. Réflexe à retenir : en anglais c'est toujours 'depend ON' (It depends on the weather).",
    grammarRuleFr:
      "Règle : Collocation prépositionnelle fixe : le verbe 'depend' se construit systématiquement avec la préposition 'on' (ou 'upon'), jamais 'of'.",
  },
  {
    cefr: "B2",
    skillTag: "Malgré / Bien que",
    sentence:
      "______ the rigorous stress tests conducted last week, the prototype failed under peak thermal load.",
    options: ["Although", "Despite", "Even though", "Whereas"],
    correctIndex: 1,
    explanationFr:
      "Astuce simple : regardez juste après le trou. Il n'y a qu'une chose ('les tests rigoureux') sans verbe conjugué → on met 'Despite' (= malgré). 'Although' et 'Even though' demandent une vraie phrase avec quelqu'un qui fait une action.",
    grammarRuleFr:
      "Règle : 'Despite' est une préposition suivie d'un groupe nominal ('the rigorous stress tests...'). 'Although', 'Even though' et 'Whereas' sont des conjonctions qui exigent une proposition complète (sujet + verbe conjugué).",
  },
  {
    cefr: "B2",
    skillTag: "Faux-ami FR/EN",
    sentence:
      "We are ______ migrating our legacy microservices to Kubernetes; the full transition should finish next quarter.",
    options: ["actually", "eventually", "currently", "sensibly"],
    correctIndex: 2,
    explanationFr:
      "Faux-ami classique : 'actuellement' se dit 'currently'. 'Actually' veut dire 'en fait / en réalité', et 'eventually' veut dire 'au final / à la longue'.",
    grammarRuleFr:
      "Règle lexicale : adverbe de temps 'currently' (= actuellement) vs faux-amis 'actually' (en réalité) et 'eventually' (finalement).",
  },
  {
    cefr: "B2",
    skillTag: "Action terminée avant une date",
    sentence:
      "By the time the external auditors arrive on Thursday, our compliance team ______ all calibration logs.",
    options: ["will review", "will have reviewed", "has reviewed", "would review"],
    correctIndex: 1,
    explanationFr:
      "Réflexe 'By the time' (= d'ici à ce que...) : cela veut dire que le travail sera DÉJÀ fini au moment où ils arriveront → 'will have + fini' ('will have reviewed').",
    grammarRuleFr:
      "Règle : La locution temporelle 'By the time + présent simple' projette un repère d'achèvement futur exigeant le Future Perfect ('will have + participe passé').",
  },
  {
    cefr: "B2",
    skillTag: "Structure de phrase",
    sentence:
      "All field technicians are required ______ protective eyewear before entering the turbine assembly bay.",
    options: ["wear", "wearing", "to wear", "worn"],
    correctIndex: 2,
    explanationFr:
      "Avec 'be required / asked / expected' (= être tenu de / devoir), on enchaîne toujours avec 'TO + verbe' : 'required TO wear'.",
    grammarRuleFr:
      "Règle : À la voix passive, les verbes d'obligation ou d'injonction ('be required / expected / asked') sont suivis d'une proposition infinitive avec 'to' ('to wear').",
  },
  {
    cefr: "C1",
    skillTag: "Effet de style",
    sentence:
      "Not only ______ the firmware vulnerability, but they also deployed a hotfix within two hours.",
    options: [
      "the team identified",
      "identified the team",
      "did the team identify",
      "has identified the team",
    ],
    correctIndex: 2,
    explanationFr:
      "Quand une phrase démarre fort par 'Not only', 'Never' ou 'Rarely', l'anglais retourne l'ordre des mots comme dans une question : 'Not only DID the team identify...'.",
    grammarRuleFr:
      "Règle : Un adverbe négatif ou restrictif placé en tête de proposition ('Not only', 'Seldom', 'Never') déclenche une inversion sujet-auxiliaire au prétérit ('did the team identify').",
  },
  {
    cefr: "C1",
    skillTag: "Si dans le passé",
    sentence:
      "Had the supplier notified us earlier about the resin shortage, we ______ an alternative batch in time.",
    options: ["could source", "would have sourced", "will have sourced", "sourced"],
    correctIndex: 1,
    explanationFr:
      "'Had the supplier notified...' est une façon raccourcie de dire 'If the supplier had notified...' (Si le fournisseur nous avait prévenus...). La suite logique est 'on aurait commandé' = 'would have sourced'.",
    grammarRuleFr:
      "Règle : Conditionnel de type 3 avec inversion de 'had' sans 'if' ('Had + sujet + participe passé'), appelant le conditionnel passé ('would have + participe passé') dans la principale.",
  },
];

export const STARTER_GRAMMAR_BY_LEVEL: Record<CefrLevel, ReadingGrammarItem[]> = {
  B1: [
    {
      sentence: "I have worked as an automation engineer in Toulouse ______ 2023.",
      options: ["for", "since", "during", "from"],
      correctIndex: 1,
      category: "Temps & Durée",
      trapWarningFr: "Date précise de départ ou durée en années ?",
      explanationFr:
        "2023 est un point de départ précis (= depuis 2023) → on met 'since'. On utilise 'for' uniquement pour compter une durée ('for three years' = pendant 3 ans).",
      grammarRuleFr:
        "Avec le Present Perfect, la préposition 'since' introduit un point de départ daté, tandis que 'for' introduit une durée quantifiée.",
    },
    {
      sentence: "The plant manager asked us to ______ the weekly safety report before 5 p.m.",
      options: ["submit", "submitting", "submitted", "to submit"],
      correctIndex: 0,
      category: "Après 'to'",
      trapWarningFr: "Regardez juste devant le trou : le mot 'to' est déjà là.",
      explanationFr:
        "Comme 'to' est déjà écrit juste avant le trou ('asked us to ______'), on met simplement le verbe de base tout nu : 'submit'.",
      grammarRuleFr:
        "Dans la structure 'ask + COD + infinitif complet (to + base verbale)', la particule 'to' précède déjà la lacune, qui appelle la base verbale nue.",
    },
    {
      sentence: "Could you please give me some ______ on how to configure this sensor?",
      options: ["advices", "an advice", "advice", "advise"],
      correctIndex: 2,
      category: "Mot sans pluriel",
      trapWarningFr: "En anglais, 'advice' et 'information' ne prennent jamais de -s.",
      explanationFr:
        "On ne dit jamais 'an advice' ni 'advices'. Pour dire 'des conseils', on dit 'some advice'. 'Advise' avec un 's' est le verbe 'conseiller'.",
      grammarRuleFr:
        "'Advice' est un nom indénombrable invariable : il rejette l'article indéfini 'a/an' et le pluriel '-s'.",
    },
    {
      sentence: "Our new electric prototype is much ______ than the previous diesel model.",
      options: ["more quiet", "quieter", "quietest", "more quieter"],
      correctIndex: 1,
      category: "Comparaison",
      trapWarningFr: "Jamais 'more' + '-er' en même temps.",
      explanationFr:
        "Pour les adjectifs courts comme 'quiet', 'fast', 'cheap', on ajoute juste '-er' : 'quieter than'. 'More quieter' n'existe pas.",
      grammarRuleFr:
        "Comparatif de supériorité des adjectifs courts (1 à 2 syllabes) : suffixe '-er' sans adverbe 'more' ('quieter than').",
    },
    {
      sentence: "If the server ______ down tonight, the backup system will automatically take over.",
      options: ["will go", "goes", "went", "would go"],
      correctIndex: 1,
      category: "Phrase avec 'If'",
      trapWarningFr: "Jamais de 'will' juste derrière 'If'.",
      explanationFr:
        "En français on pense au futur, mais derrière 'If' l'anglais reste toujours au présent simple ('If the server goes down'), et 'will' reste dans la 2e partie.",
      grammarRuleFr:
        "Conditionnel de type 1 : la proposition subordonnée conditionnelle introduite par 'If' se conjugue au présent simple, la principale au futur ('will').",
    },
    {
      sentence: "We decided to ______ the factory visit until next Tuesday due to heavy rain.",
      options: ["cancel", "postpone", "advance", "attend"],
      correctIndex: 1,
      category: "Vocabulaire pro",
      trapWarningFr: "Indice 'until next Tuesday' : on décale, on n'annule pas.",
      explanationFr:
        "Comme on indique une nouvelle date ('until next Tuesday'), la visite aura bien lieu plus tard : 'postpone' (= reporter). 'Cancel' veut dire annuler définitivement.",
      grammarRuleFr:
        "Distinction lexicale : le verbe transitif 'postpone' (reporter à une date ultérieure, compatible avec 'until') vs 'cancel' (annuler).",
    },
    {
      sentence: "Every technician in the workshop must wear ______ protective helmet at all times.",
      options: ["a", "an", "some", "many"],
      correctIndex: 0,
      category: "Articles",
      trapWarningFr: "Le mot 'helmet' commence par un 'h' prononcé.",
      explanationFr:
        "Devant un objet au singulier ('un casque') qui commence par un son consonne (le 'h' s'entend dans 'helmet'), on met simplement 'a'.",
      grammarRuleFr:
        "Choix de l'article indéfini devant un nom dénombrable singulier : 'a' devant un son consonne initial (le 'h' aspiré de 'helmet').",
    },
    {
      sentence: "The client has not replied to our quotation ______, so we will call them tomorrow.",
      options: ["already", "yet", "still", "just"],
      correctIndex: 1,
      category: "Temps & Marqueurs",
      trapWarningFr: "Phrase négative + mot placé tout à la fin.",
      explanationFr:
        "Dans une phrase négative ('has not replied'), pour dire 'pas encore' en fin de phrase, on met toujours 'yet'.",
      grammarRuleFr:
        "Adverbe aspectuel 'yet' en fin de proposition négative ou interrogative au Present Perfect ('has not replied yet').",
    },
    {
      sentence: "Please remind the interns not to ______ any confidential files on public drives.",
      options: ["leave", "let", "stay", "remain"],
      correctIndex: 0,
      category: "Faux-ami FR/EN",
      trapWarningFr: "'Laisser quelque chose quelque part' ≠ 'let'.",
      explanationFr:
        "'Let' = laisser quelqu'un faire quelque chose (autoriser). Pour 'laisser un objet/fichier quelque part' ou oublier quelque chose, c'est 'leave'.",
      grammarRuleFr:
        "Emploi lexical : 'leave + COD + complément de lieu' (déposer/laisser un objet) vs 'let + COD + base verbale' (permettre).",
    },
    {
      sentence: "The solar panels are inspected ______ by an external maintenance contractor.",
      options: ["month", "monthly", "months", "every months"],
      correctIndex: 1,
      category: "Fréquence",
      trapWarningFr: "Cherche-t-on un nom ou un mot qui décrit 'comment / à quelle fréquence' ?",
      explanationFr:
        "Le verbe 'are inspected' a besoin d'un mot pour dire 'tous les mois' → 'monthly' (= mensuellement). 'Every' ne prend jamais de '-s' derrière.",
      grammarRuleFr:
        "Adverbe de fréquence 'monthly' modifiant le verbe passif 'are inspected' ; 'every' exige toujours un singulier.",
    },
    {
      sentence: "We need to buy new laboratory ______ before the second semester starts.",
      options: ["equipments", "an equipment", "equipment", "equip"],
      correctIndex: 2,
      category: "Mot sans pluriel",
      trapWarningFr: "'Equipment' fonctionne exactement comme 'advice' ou 'information'.",
      explanationFr:
        "En anglais, 'equipment' (équipement / matériel) ne prend jamais de '-s' et jamais de 'a/an'. On dit simplement 'new equipment'.",
      grammarRuleFr:
        "'Equipment' est un nom indénombrable collectif : il reste invariable au singulier.",
    },
    {
      sentence: "Yesterday, the power outage ______ all servers in Building B for twenty minutes.",
      options: ["affects", "affected", "has affected", "is affecting"],
      correctIndex: 1,
      category: "Temps du passé",
      trapWarningFr: "Date finie et précise : 'Yesterday'.",
      explanationFr:
        "Dès qu'un moment précis et terminé est écrit ('Yesterday', 'last week', 'in 2022'), on met le passé simple ('affected'), pas 'has affected'.",
      grammarRuleFr:
        "Prétérit simple obligatoire en présence d'un marqueur temporel révolu et daté ('Yesterday').",
    },
    {
      sentence: "Is there ______ space left on the server rack for two additional switches?",
      options: ["enough", "too", "many", "few"],
      correctIndex: 0,
      category: "Quantité",
      trapWarningFr: "Placé juste devant un nom : '______ space'.",
      explanationFr:
        "'Enough' se place devant un nom ('enough space' = assez de place). 'Too' ne se met pas seul devant un nom (il faudrait 'too much').",
      grammarRuleFr:
        "Déterminant quantifieur 'enough' placé devant un nom indénombrable ('space').",
    },
    {
      sentence: "Our supplier apologized ______ the two-day delay in delivering the microcontrollers.",
      options: ["to", "for", "about", "of"],
      correctIndex: 1,
      category: "Prépositions",
      trapWarningFr: "On s'excuse POUR une erreur ('for'), et À une personne ('to').",
      explanationFr:
        "Réflexe simple : 'apologize FOR something' (s'excuser pour un retard/une erreur) et 'apologize TO someone' (s'excuser auprès de quelqu'un).",
      grammarRuleFr:
        "Construction prépositionnelle du verbe 'apologize' : 'apologize for + cause' / 'apologize to + destinataire'.",
    },
    {
      sentence: "Both Marie and Lucas ______ attending the robotics conference in Lyon next week.",
      options: ["is", "are", "was", "has"],
      correctIndex: 1,
      category: "Accord sujet-verbe",
      trapWarningFr: "'Both A and B' = deux personnes.",
      explanationFr:
        "'Both Marie and Lucas' = eux deux → c'est toujours pluriel ('are attending'). Attention aussi au contexte futur ('next week').",
      grammarRuleFr:
        "Le sujet coordonné par 'Both ... and ...' entraîne systématiquement un accord verbal au pluriel.",
    },
  ],
  B2: [
    {
      sentence:
        "______ the rigorous stress tests conducted last week, the prototype failed under peak thermal load.",
      options: ["Although", "Despite", "Even though", "Whereas"],
      correctIndex: 1,
      category: "Malgré vs Bien que",
      trapWarningFr: "Regardez ce qui suit le trou : une chose ou une phrase complète ?",
      explanationFr:
        "Astuce simple : juste après le trou, on a seulement une chose ('les tests rigoureux') sans verbe conjugué → mettez 'Despite' (= malgré). 'Although' et 'Even though' s'utilisent quand il y a une vraie phrase complète derrière.",
      grammarRuleFr:
        "'Despite' est une préposition qui introduit un groupe nominal ('the rigorous stress tests...'). À l'inverse, 'Although', 'Even though' et 'Whereas' sont des conjonctions de subordination exigeant une proposition complète (sujet + verbe conjugué).",
    },
    {
      sentence:
        "The lead architect insisted that the database migration ______ postponed until the security audit is signed off.",
      options: ["is", "be", "was", "will be"],
      correctIndex: 1,
      category: "Exigence formelle",
      trapWarningFr: "Après 'insist / require / recommend + that', le verbe reste tout nu.",
      explanationFr:
        "Classique qui surprend à l'oreille : après un ordre, un conseil ou une exigence ('insist that', 'recommend that', 'require that'), l'anglais pro laisse le verbe de base tout nu ('be').",
      grammarRuleFr:
        "Subjonctif mandatif anglais : après les verbes d'exigence ou de recommandation ('insist', 'recommend', 'require' + 'that'), la subordonnée emploie la base verbale nue ('be').",
    },
    {
      sentence:
        "By the time the external auditors arrive on Thursday, our compliance team ______ all calibration logs.",
      options: ["will review", "will have reviewed", "has reviewed", "would review"],
      correctIndex: 1,
      category: "Action déjà finie",
      trapWarningFr: "Indice clé : 'By the time...' = au moment où ils arriveront, ce sera déjà fait.",
      explanationFr:
        "Dès que vous voyez 'By the time + présent', demandez-vous : est-ce que la tâche sera déjà bouclée à cette date ? Oui → 'will have + participe' ('will have reviewed').",
      grammarRuleFr:
        "Concordance temporelle future : la conjonction 'By the time + présent simple' situe un point d'achèvement dans le futur et impose le Future Perfect ('will have + participe passé').",
    },
    {
      sentence:
        "We are ______ migrating our legacy microservices to Kubernetes; the full transition should finish next quarter.",
      options: ["actually", "eventually", "currently", "presently"],
      correctIndex: 2,
      category: "Faux-ami FR/EN",
      trapWarningFr: "'Actually' ne veut PAS dire 'actuellement'.",
      explanationFr:
        "À retenir : 'currently' = actuellement / en ce moment. 'Actually' = en fait / en réalité. 'Eventually' = finalement / à terme.",
      grammarRuleFr:
        "Distinction lexicale (faux-amis francophones) : adverbe temporel 'currently' (en cours) vs adverbe discursif 'actually' (en réalité) et 'eventually' (finalement).",
    },
    {
      sentence:
        "The R&D department is looking forward ______ the new thermal imaging lab next month.",
      options: ["to open", "to opening", "opening", "open"],
      correctIndex: 1,
      category: "Piège du 'to + -ing'",
      trapWarningFr: "Ici 'to' fait partie de 'look forward to', donc le verbe prend -ing.",
      explanationFr:
        "Normalement après 'to' on met le verbe normal, SAUF dans quelques expressions figées très testées : 'look forward to' (avoir hâte de), 'be used to' (avoir l'habitude de) → toujours '-ing' derrière ('to opening').",
      grammarRuleFr:
        "Dans les locutions prépositionnelles 'look forward to', 'be used to' ou 'object to', 'to' est une préposition et commande donc le gérondif en '-ing'.",
    },
    {
      sentence:
        "Please make sure the backup generators are checked regularly to ______ unexpected downtime.",
      options: ["avoid", "prevent", "protect", "escape"],
      correctIndex: 1,
      category: "Faux-ami / Collocation",
      trapWarningFr: "Différence subtile entre 'avoid' et 'prevent' face à une panne.",
      explanationFr:
        "'Prevent' = empêcher un problème technique d'arriver ('prevent downtime'). 'Avoid' = contourner/éviter quelque chose ou quelqu'un déjà là ('avoid traffic').",
      grammarRuleFr:
        "Précision lexicale en anglais technique : 'prevent + risque/panne' (empêcher de survenir) vs 'avoid' (se tenir à l'écart de).",
    },
    {
      sentence:
        "The battery management firmware will be deployed ______ all safety checks pass.",
      options: ["unless", "provided that", "despite", "in case of"],
      correctIndex: 1,
      category: "Connecteurs",
      trapWarningFr: "Le déploiement a lieu À CONDITION QUE les tests réussissent.",
      explanationFr:
        "'Provided that' veut dire 'à condition que / pourvu que'. 'Unless' voudrait dire le contraire ('à moins que').",
      grammarRuleFr:
        "Conjonction conditionnelle positive 'provided that' (= 'as long as'), suivie d'une proposition conjuguée au présent simple.",
    },
    {
      sentence:
        "Neither the hardware sensors nor the central gateway ______ responding to ping requests.",
      options: ["is", "are", "were", "have been"],
      correctIndex: 0,
      category: "Accord piège",
      trapWarningFr: "Avec 'Neither A nor B', on regarde le mot le PLUS PROCHE du verbe.",
      explanationFr:
        "Astuce visuelle : avec 'Neither ... nor ...' ou 'Either ... or ...', le verbe s'accorde uniquement avec le dernier bloc juste avant lui ('the central gateway', au singulier) → 'is'.",
      grammarRuleFr:
        "Règle de proximité avec la corrélation 'Neither ... nor ...' : l'accord du verbe suit le noyau nominal du second sujet ('the central gateway', singulier).",
    },
    {
      sentence:
        "The manufacturing defect turned out to be far more ______ than our initial inspection suggested.",
      options: ["serious", "seriously", "seriousness", "most serious"],
      correctIndex: 0,
      category: "Adjectif vs Adverbe",
      trapWarningFr: "Le verbe 'to be' demande comment est la chose (adjectif), pas '-ly'.",
      explanationFr:
        "Derrière 'be / seem / become / look', on décrit l'état de la chose avec un adjectif ('more serious'), jamais un mot en '-ly'.",
      grammarRuleFr:
        "Attribut du sujet après le verbe copule 'to be' : emploi de l'adjectif qualificatif au comparatif ('far more serious'), et non de l'adverbe.",
    },
    {
      sentence:
        "Before submitting the patent application, the legal team asked us to ______ our technical summary.",
      options: ["resume", "summarize", "assume", "consume"],
      correctIndex: 1,
      category: "Faux-ami FR/EN",
      trapWarningFr: "'Resume' ne veut PAS dire 'résumer'.",
      explanationFr:
        "Faux-ami classique : 'resume' veut dire 'reprendre / continuer' (après une pause). Pour 'résumer' un document, on dit 'summarize'.",
      grammarRuleFr:
        "Faux-ami franco-anglais : 'summarize' (faire la synthèse) vs 'resume' (reprendre une activité interrompue).",
    },
    {
      sentence:
        "All employees ______ travel expenses exceed 500 euros must obtain prior director approval.",
      options: ["who", "whose", "which", "whom"],
      correctIndex: 1,
      category: "Pronom de possession",
      trapWarningFr: "Les frais DE CES employés → idée de 'dont les...'.",
      explanationFr:
        "Quand on peut traduire par 'dont les...' (les employés DONT les frais dépassent 500 €), c'est toujours 'whose' juste devant le nom ('whose travel expenses').",
      grammarRuleFr:
        "Pronom relatif possessif 'whose' (= dont le/la/les), déterminant directement le nom suivant sans article.",
    },
    {
      sentence:
        "The cooling unit should be replaced every five years ______ ensure optimal turbine efficiency.",
      options: ["so that", "in order to", "because of", "for"],
      correctIndex: 1,
      category: "But / Objectif",
      trapWarningFr: "Juste derrière le trou : le verbe 'ensure' tout nu.",
      explanationFr:
        "Pour dire 'afin de + verbe', on utilise 'in order to' (ou 'to'). 'So that' demande quelqu'un + un verbe derrière ('so that we ensure...'). 'For' ne se met pas devant un verbe tout nu.",
      grammarRuleFr:
        "Expression du but devant un infinitif : locution prépositionnelle 'in order to + base verbale', contrairement à 'so that + proposition'.",
    },
    {
      sentence:
        "Dr. Patel had her research assistant ______ all three wind-tunnel datasets before noon.",
      options: ["to verify", "verify", "verified", "verifying"],
      correctIndex: 1,
      category: "Faire faire quelque chose",
      trapWarningFr: "Avec 'have someone DO something', pas de 'to'.",
      explanationFr:
        "Quand on demande à quelqu'un de faire une tâche ('have + personne + action'), on met le verbe tout nu sans 'to' : 'had her assistant verify'.",
      grammarRuleFr:
        "Structure factitive active 'have + agent + base verbale nue' (sans 'to'), distincte de 'ask/tell someone to + V'.",
    },
    {
      sentence:
        "Shipping delays were largely caused ______ customs bottlenecks at the Rotterdam terminal.",
      options: ["by", "from", "of", "with"],
      correctIndex: 0,
      category: "Voix passive",
      trapWarningFr: "Après un verbe passif ('were caused'), l'auteur ou la cause s'introduit par 'by'.",
      explanationFr:
        "En français on hésite entre 'par' et 'de'. En anglais, à la forme passive ('was caused / was designed / was delayed'), on met presque toujours 'by'.",
      grammarRuleFr:
        "Complément d'agent à la voix passive introduit systématiquement par la préposition 'by'.",
    },
    {
      sentence:
        "Only three engineers were ______ to enter the cleanroom during the optical calibration.",
      options: ["sensible", "sensitive", "allowed", "agreed"],
      correctIndex: 2,
      category: "Structure passive",
      trapWarningFr: "Autorisés à entrer = 'allowed to'.",
      explanationFr:
        "Pour dire 'être autorisé à', on dit 'be allowed to'. Attention : 'agree' ne s'utilise pas comme ça pour une personne ('he was agreed' est faux).",
      grammarRuleFr:
        "Voix passive du verbe de permission 'allow' suivie de l'infinitif avec 'to' ('were allowed to enter').",
    },
  ],
  C1: [
    {
      sentence:
        "Not only ______ the firmware vulnerability, but they also deployed a hotfix within two hours.",
      options: [
        "the team identified",
        "identified the team",
        "did the team identify",
        "has identified the team",
      ],
      correctIndex: 2,
      category: "Inversion en début de phrase",
      trapWarningFr: "Dès que la phrase commence par 'Not only / Never / Seldom', on inverse comme une question.",
      explanationFr:
        "En commençant par 'Not only' pour insister, l'anglais bascule sur la forme interrogative : 'Not only DID the team identify...' (et surtout pas 'Not only the team identified').",
      grammarRuleFr:
        "Inversion négative/restrictive : lorsqu'un adverbe comme 'Not only', 'Seldom' ou 'Rarely' ouvre la phrase, il impose une inversion auxiliaire-sujet ('did the team identify').",
    },
    {
      sentence:
        "Had the supplier notified us earlier about the resin shortage, we ______ an alternative batch in time.",
      options: ["could source", "would have sourced", "will have sourced", "sourced"],
      correctIndex: 1,
      category: "'Si' raccourci au passé",
      trapWarningFr: "'Had the supplier...' veut simplement dire 'If the supplier had...'.",
      explanationFr:
        "Astuce : remplacez mentalement 'Had the supplier notified' par 'If the supplier had notified'. La suite logique est 'on aurait commandé' = 'would have sourced'.",
      grammarRuleFr:
        "Conditionnel de type 3 inversé sans conjonction ('Had + sujet + participe passé' = 'If + sujet + had + participe passé'), suivi du conditionnel passé ('would have sourced').",
    },
    {
      sentence:
        "______ thoroughly before shipment, the batch of optical sensors exhibited zero drift during commissioning.",
      options: ["Having tested", "Having been tested", "Testing", "To test"],
      correctIndex: 1,
      category: "Qui fait l'action ?",
      trapWarningFr: "Regardez le sujet juste après la virgule : 'the batch' — il est testé, il ne teste pas.",
      explanationFr:
        "Un lot de capteurs ne peut pas se tester tout seul : il A ÉTÉ testé. Il faut donc la forme passive 'Having been tested' (= Après avoir été testé).",
      grammarRuleFr:
        "Proposition participiale antérieure au passif : le sujet de la proposition principale ('the batch') subissant l'action, la participiale exige la voix passive ('Having been tested').",
    },
    {
      sentence:
        "The committee approved the turbine redesign, ______ its higher upfront manufacturing cost.",
      options: ["nevertheless", "notwithstanding", "even though", "whereas"],
      correctIndex: 1,
      category: "Mot soutenu + nom",
      trapWarningFr: "Même logique que 'Despite' : juste derrière le trou il n'y a qu'un bloc de mots sans verbe.",
      explanationFr:
        "'Notwithstanding' est l'équivalent très formel de 'despite' (= malgré) : il se place directement devant une chose ('son coût plus élevé').",
      grammarRuleFr:
        "'Notwithstanding' fonctionne ici comme préposition concessive devant un groupe nominal, tandis que 'nevertheless' est un adverbe de liaison et 'even though'/'whereas' des conjonctions.",
    },
    {
      sentence:
        "Should any anomaly ______ during the overnight load test, the failsafe relay will isolate the circuit.",
      options: ["arises", "arise", "arose", "will arise"],
      correctIndex: 1,
      category: "'Should' à la place de 'If'",
      trapWarningFr: "'Should any anomaly...' = 'If any anomaly happens...'. Après 'Should', pas de -s.",
      explanationFr:
        "Dans les documents techniques, 'Should + sujet + verbe' remplace 'If...' ('Au cas où une anomalie surviendrait'). Comme 'Should' porte déjà la structure, le verbe reste tout nu sans -s : 'arise'.",
      grammarRuleFr:
        "Inversion conditionnelle avec le modal 'Should' en tête de subordonnée ('Should + sujet + base verbale'), équivalent formel d'un conditionnel 1.",
    },
    {
      sentence:
        "Little ______ that the minor voltage spike had already corrupted the telemetry buffer.",
      options: ["the operator knew", "did the operator know", "knew the operator", "had the operator known"],
      correctIndex: 1,
      category: "Inversion littéraire / C1",
      trapWarningFr: "'Little' au tout début = 'Ne se doutait guère que...'.",
      explanationFr:
        "Quand 'Little' ouvre la phrase au sens négatif ('On ne se doutait pas du tout que...'), on inverse comme dans une question : 'Little DID the operator know'.",
      grammarRuleFr:
        "Inversion sujet-auxiliaire déclenchée par l'adverbe à valeur négative 'Little' en position frontale ('Little did + sujet + base verbale').",
    },
    {
      sentence:
        "Were the board ______ the R&D budget by 15%, we could hire two embedded-systems engineers immediately.",
      options: ["expanding", "to expand", "expanded", "expand"],
      correctIndex: 1,
      category: "Hypothèse formelle",
      trapWarningFr: "'Were + sujet + TO + verbe' = façon soutenue de dire 'If the board expanded...'.",
      explanationFr:
        "Retenez ce schéma très prisé en C1 : 'Were + quelqu'un + TO + action' = 'Si jamais quelqu'un faisait...'. Ici donc : 'Were the board TO expand'.",
      grammarRuleFr:
        "Conditionnel de type 2 inversé de registre soutenu : 'Were + sujet + infinitif complet (to + V)' exprimant une hypothèse future peu probable.",
    },
    {
      sentence:
        "It is imperative that every contractor ______ strictly to the updated hazardous-material protocol.",
      options: ["adheres", "adhere", "adhered", "will adhere"],
      correctIndex: 1,
      category: "Exigence formelle",
      trapWarningFr: "Après 'It is imperative / essential / vital that...', verbe sans -s.",
      explanationFr:
        "Même si 'every contractor' est singulier, après 'It is imperative that' on enlève le '-s' et on garde le verbe tout nu : 'adhere'.",
      grammarRuleFr:
        "Subjonctif mandatif après adjectif d'obligation ('It is imperative/vital/essential that + sujet + base verbale invariable').",
    },
    {
      sentence:
        "Seldom ______ such consistent thermal efficiency across an entire fleet of prototype inverters.",
      options: ["we have observed", "have we observed", "we observed", "did we observed"],
      correctIndex: 1,
      category: "Inversion négative",
      trapWarningFr: "'Seldom' (= rarement) en tête de phrase inverse l'auxiliaire.",
      explanationFr:
        "Avec 'Seldom' ou 'Rarely' tout devant, on met l'auxiliaire avant 'we' : 'Seldom HAVE we observed' (jamais 'Seldom we have...').",
      grammarRuleFr:
        "Inversion auxiliaire-sujet au Present Perfect induite par l'adverbe restrictif frontal 'Seldom'.",
    },
    {
      sentence:
        "The plant expansion will proceed as planned, ______ no unexpected zoning objections arise this month.",
      options: ["provided", "unless", "lest", "whereby"],
      correctIndex: 0,
      category: "Condition soutenue",
      trapWarningFr: "'Assuming / Provided' = à condition qu'aucune objection ne surgisse.",
      explanationFr:
        "Attention au sens négatif caché dans 'no unexpected objections' : on veut dire 'à condition qu'il n'y ait pas d'objections' → 'provided'. 'Unless' ferait un double négatif.",
      grammarRuleFr:
        "Conjonction conditionnelle 'provided (that)' compatible avec une proposition à polarité négative ('no objections').",
    },
    {
      sentence:
        "So severe ______ the supply chain disruption that three assembly lines had to halt for a week.",
      options: ["was", "it was", "had been", "did"],
      correctIndex: 0,
      category: "Inversion avec 'So'",
      trapWarningFr: "'So + adjectif' tout au début = on inverse le verbe juste derrière.",
      explanationFr:
        "Quand une phrase commence par 'So + adjectif' ('So severe', 'So complex'), on inverse tout de suite le verbe 'was' devant le sujet ('So severe WAS the disruption that...').",
      grammarRuleFr:
        "Inversion d'emphase 'So + adjectif + be + sujet + that...' mettant en relief l'intensité de la cause.",
    },
    {
      sentence:
        "The acoustic shield is engineered so as to minimize vibration, ______ extending bearing lifespan.",
      options: ["thereby", "whereas", "notwithstanding", "nonetheless"],
      correctIndex: 0,
      category: "Conséquence C1",
      trapWarningFr: "'...ce qui permet ainsi de prolonger' → mot suivi de '-ing'.",
      explanationFr:
        "'Thereby' (= par là même / ce qui permet ainsi de) se combine très souvent avec un verbe en '-ing' juste derrière : 'thereby extending...'.",
      grammarRuleFr:
        "Adverbe consécutif 'thereby' suivi d'un participe présent en '-ing' pour exprimer le résultat direct de l'action précédente.",
    },
    {
      sentence:
        "No sooner ______ the patch than several edge nodes reported a significant drop in packet loss.",
      options: [
        "we deployed",
        "had we deployed",
        "we had deployed",
        "did we deployed",
      ],
      correctIndex: 1,
      category: "Séquence immédiate",
      trapWarningFr: "'No sooner ... than' (= à peine ... que) demande l'inversion avec 'had'.",
      explanationFr:
        "Expression fixe C1 : 'No sooner HAD we [fait X] THAN [Y est arrivé]'. Toujours 'had' devant le sujet et 'than' (jamais 'when') au milieu.",
      grammarRuleFr:
        "Corrélation temporelle inversée 'No sooner + had + sujet + participe passé + than + prétérit' exprimant l'immédiateté.",
    },
    {
      sentence:
        "Rather than ______ the entire turbine housing, the technicians machined a custom titanium sleeve.",
      options: ["replace", "to replace", "replaced", "replaces"],
      correctIndex: 0,
      category: "Parallélisme",
      trapWarningFr: "Après 'Rather than' en début de phrase, on met le verbe nu (ou '-ing').",
      explanationFr:
        "Après 'Rather than' (= plutôt que de), on utilise soit le verbe de base tout nu ('Rather than replace'), soit '-ing' — jamais 'to replace'.",
      grammarRuleFr:
        "Locution prépositionnelle/conjonctive 'Rather than' en tête de phrase régissant la base verbale nue ('replace') ou le gérondif, à l'exclusion de l'infinitif avec 'to'.",
    },
    {
      sentence:
        "The feasibility study was ______ flawed, as its baseline energy assumptions ignored seasonal peak demand.",
      options: ["fundamentally", "fundamental", "foundation", "fundamentalist"],
      correctIndex: 0,
      category: "Modificateur d'adjectif",
      trapWarningFr: "Pour préciser un adjectif ('flawed'), il faut la forme en '-ly'.",
      explanationFr:
        "'Flawed' est un adjectif (= défaillant / biaisé). Pour dire 'à quel point' il est biaisé, on ajoute '-ly' devant : 'fundamentally flawed'.",
      grammarRuleFr:
        "Adverbe de manière/degré en '-ly' ('fundamentally') modifiant l'adjectif participe 'flawed'.",
    },
  ],
};

export const SPEAKING_CATEGORIES: SpeakingCategory[] = [
  "Projets & Réunions",
  "Incidents & Technique",
  "Entretiens & Carrière",
  "Débats TOEIC / Linguaskill",
];

export const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  // 1. Projets & Réunions
  {
    id: "spk-delay",
    category: "Projets & Réunions",
    title: "Expliquer un retard de livraison technique",
    contextLabel: "Gestion de projet · 45s",
    question:
      "Your client expected the new API module this Friday, but QA found a critical memory leak. Explain the situation in 45 seconds, propose a revised timeline, and reassure the client.",
    hintFr: "Phrases courtes : cause claire, impact exact, nouvelle date + mesure corrective.",
    targetDurationSec: 45,
  },
  {
    id: "spk-architecture",
    category: "Projets & Réunions",
    title: "Défendre un choix d'architecture",
    contextLabel: "Réunion R&D · 45s",
    question:
      "A colleague wants to rewrite an entire legacy service from scratch, while you recommend incremental refactoring. Present two concrete arguments for your approach.",
    hintFr: "Liens utiles : 'Rewriting takes longer...', 'In terms of risk...', 'From a cost standpoint...'.",
    targetDurationSec: 45,
  },
  {
    id: "spk-scope-creep",
    category: "Projets & Réunions",
    title: "Recadrer une demande hors périmètre",
    contextLabel: "Comité produit · 45s",
    question:
      "A stakeholder asks to add three new dashboard reports two days before release. Politely push back, explain the trade-off, and propose adding them to the next sprint.",
    hintFr: "Formules pro : 'We can certainly include that in...', 'However, adding it right now would delay...'.",
    targetDurationSec: 45,
  },
  {
    id: "spk-supplier-delay",
    category: "Projets & Réunions",
    title: "Négocier avec un fournisseur en retard",
    contextLabel: "Achats & Supply Chain · 45s",
    question:
      "Your battery supplier just announced a two-week delay on cells needed for assembly. Call them to ask for partial delivery now and clarify penalty or air-freight options.",
    hintFr: "Pensez à : 'What if we split the shipment?', 'Can you confirm by tomorrow morning?'.",
    targetDurationSec: 45,
  },

  // 2. Incidents & Technique
  {
    id: "spk-incident",
    category: "Incidents & Technique",
    title: "Débriefing d'incident en production",
    contextLabel: "Post-mortem · 60s",
    question:
      "Describe a technical problem or bug you solved recently (in a project or internship): what happened, how you diagnosed the root cause, and what changed afterward.",
    hintFr: "Racontez au passé simple ('We noticed...', 'I checked...') et attention à 'responsible for' / 'resulted in'.",
    targetDurationSec: 60,
  },
  {
    id: "spk-lab-safety",
    category: "Incidents & Technique",
    title: "Signaler un défaut sur un banc d'essai",
    contextLabel: "Sécurité & Qualité · 45s",
    question:
      "During overnight thermal testing, one sensor showed abnormal drift. Summarize what you observed, why you paused the test bench, and what calibration step is needed next.",
    hintFr: "Lexique utile : 'abnormal readings', 'for safety reasons', 'before resuming the test'.",
    targetDurationSec: 45,
  },
  {
    id: "spk-cyber-alert",
    category: "Incidents & Technique",
    title: "Expliquer une mise à jour de sécurité urgente",
    contextLabel: "Cybersécurité · 45s",
    question:
      "Your team must roll out an emergency patch that causes a 15-minute service interruption tonight. Explain to non-technical managers why it cannot wait until next week.",
    hintFr: "Vulgarisez simplement : 'To protect customer data...', 'The downtime will last only 15 minutes...'.",
    targetDurationSec: 45,
  },
  {
    id: "spk-perf-tradeoff",
    category: "Incidents & Technique",
    title: "Choisir entre précision et temps de calcul",
    contextLabel: "IA / Embarqué · 45s",
    question:
      "Your machine learning model is 2% more accurate than a lighter version, but uses three times more battery on the embedded device. Explain which one you deploy and why.",
    hintFr: "Structure : 'Although X is slightly more accurate, Y is far more practical because...'.",
    targetDurationSec: 45,
  },

  // 3. Entretiens & Carrière
  {
    id: "spk-intro",
    category: "Entretiens & Carrière",
    title: "Pitch ingénieur en 60 secondes",
    contextLabel: "Entretien d'embauche · 60s",
    question:
      "Introduce your engineering background, highlight one project you are proud of, and explain what kind of international technical role you are looking for next.",
    hintFr: "Attention à 'I have been studying for 4 years' (pas 'since 4 years') et 'Currently' (pas 'Actually').",
    targetDurationSec: 60,
  },
  {
    id: "spk-conflict",
    category: "Entretiens & Carrière",
    title: "Gérer un désaccord dans une équipe",
    contextLabel: "Question comportementale · 60s",
    question:
      "Tell me about a time you disagreed with a teammate on a technical decision. How did you listen to their view and reach a constructive solution?",
    hintFr: "Pensez à : 'Instead of arguing, we ran a quick benchmark...', 'Eventually, we agreed on...'.",
    targetDurationSec: 60,
  },
  {
    id: "spk-mistake",
    category: "Entretiens & Carrière",
    title: "Parler d'une erreur et de ce qu'on a appris",
    contextLabel: "Entretien PFE / CDI · 60s",
    question:
      "Describe a mistake or miscalculation you made during an internship or school project, and explain the concrete process you put in place so it never happened again.",
    hintFr: "Attention : 'make a mistake' (jamais 'do a mistake'), 'explain to the team' (jamais 'explain me').",
    targetDurationSec: 60,
  },
  {
    id: "spk-remote-team",
    category: "Entretiens & Carrière",
    title: "Travailler avec des équipes en Inde ou aux US",
    contextLabel: "Contexte international · 45s",
    question:
      "How do you keep communication clear when collaborating with engineering teams across different time zones and English accents?",
    hintFr: "Idées simples : comptes-rendus écrits après appel, reformulation polie, créneaux de chevauchement.",
    targetDurationSec: 45,
  },

  // 4. Débats TOEIC / Linguaskill
  {
    id: "spk-tradeoff",
    category: "Débats TOEIC / Linguaskill",
    title: "Arbitrage Coût vs Fiabilité",
    contextLabel: "Linguaskill Partie B · 45s",
    question:
      "In industrial automation, should companies prioritize reducing unit costs or investing in predictive maintenance sensors? Give a balanced opinion with one example.",
    hintFr: "Évitez les calques : 'it depends on' (pas 'of'), 'save money' (pas 'make economies').",
    targetDurationSec: 45,
  },
  {
    id: "spk-ai-tools",
    category: "Débats TOEIC / Linguaskill",
    title: "Faut-il encadrer l'IA générative en R&D ?",
    contextLabel: "Prise de position · 45s",
    question:
      "Do AI coding and design assistants make junior engineers more productive, or do they weaken core engineering fundamentals? Take a clear stance with two reasons.",
    hintFr: "Enchaînez : 'On the one hand...', 'However, without code reviews...', 'In conclusion...'.",
    targetDurationSec: 45,
  },
  {
    id: "spk-hybrid-work",
    category: "Débats TOEIC / Linguaskill",
    title: "Télétravail vs présence en laboratoire",
    contextLabel: "Vie d'entreprise · 45s",
    question:
      "Some engineering firms require full-time office attendance to boost collaboration, while others allow remote work. What balance works best in your field?",
    hintFr: "Comparez tâches hardware/labo et tâches de conception/documentation au calme.",
    targetDurationSec: 45,
  },
  {
    id: "spk-green-tech",
    category: "Débats TOEIC / Linguaskill",
    title: "Réglementation verte : frein ou moteur ?",
    contextLabel: "Industrie durable · 45s",
    question:
      "Do strict environmental standards slow down industrial innovation, or do they push engineers to invent better products? Support your view with one example.",
    hintFr: "Utilisez des connecteurs simples : 'At first glance...', 'In the long run...', 'For instance...'.",
    targetDurationSec: 45,
  },
];

export function buildDefaultWeeklyPlan(
  level: CefrLevel,
  targetExam: "TOEIC" | "Linguaskill",
  dailyMinutes: number
): PlannedSession[] {
  const short = Math.max(10, Math.round(dailyMinutes * 0.6));
  const full = Math.max(15, dailyMinutes);

  return [
    {
      id: "plan-mon",
      dayIndex: 0,
      module: "listening",
      title: `Écoute Duo US + Indien (${level})`,
      durationMin: full,
      accent: "mixed_in_us",
      topic: "software",
      completedDates: [],
    },
    {
      id: "plan-tue",
      dayIndex: 1,
      module: "reading",
      title:
        targetExam === "TOEIC"
          ? `Pièges Part 5 : Faux-amis & Temps (${level})`
          : `Clinique Reading & Connecteurs (${level})`,
      durationMin: short,
      completedDates: [],
    },
    {
      id: "plan-wed",
      dayIndex: 2,
      module: "speaking",
      title: "Oral 45s + modèle audio C1 à répéter",
      durationMin: short,
      completedDates: [],
    },
    {
      id: "plan-thu",
      dayIndex: 3,
      module: "listening",
      title: `Écoute Accent Australien / UK (${level})`,
      durationMin: full,
      accent: "au",
      topic: "energy",
      completedDates: [],
    },
    {
      id: "plan-fri",
      dayIndex: 4,
      module: "reading",
      title: `Document pro & inférences Part 7 (${level})`,
      durationMin: full,
      completedDates: [],
    },
    {
      id: "plan-sat",
      dayIndex: 5,
      module: "speaking",
      title: "Révision carnet de pièges + 1 sujet d'entretien",
      durationMin: short,
      completedDates: [],
    },
    {
      id: "plan-sun",
      dayIndex: 6,
      module: "rest",
      title: "Repos ou écoute libre de rattrapage",
      durationMin: 10,
      completedDates: [],
    },
  ];
}

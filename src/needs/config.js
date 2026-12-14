// Balanço das necessidades: todos os números num só lugar. Taxas por HORA de jogo.
export const NEEDS = {
  sede:    { decay: 6, warn: 40, crit: 20 },
  fome:    { decay: 4, warn: 40, crit: 20 },
  energia: { decay: 4, warn: 30, crit: 15 },
  saude:   { warn: 50, crit: 25 },
};

export const RULES = {
  runEnergyMult: 2,        // correndo cansa o dobro
  hungryBelow: 25,         // abaixo disso a fome faz cansar mais
  hungryEnergyMult: 1.5,
  sleepDecayMult: 0.6,     // dormindo, fome e sede caem mais devagar
  sitEnergy: 6,            // sentado: energia por hora
  sleepEnergy: { abrigo: 16, papelao: 11, chao: 7 },  // dormindo: energia por hora, por lugar
  agasalhoBonus: 3,        // energia extra por hora dormindo fora do abrigo com agasalho
  damage: { sede: 4, fome: 2, exaustao: 1 },          // saúde perdida por hora com a necessidade em 0
  regen: 1,                // saúde recuperada por hora quando tudo está acima de regenAbove
  regenSleepAbrigo: 2,
  regenAbove: 50,
  lowEnergy: 20,           // abaixo: não corre e anda mais devagar
  lowEnergySpeed: 0.8,
  rainEnergyMult: 1.5,     // 11.2b: andando na chuva ao relento cansa mais (4 → 6 por hora). Sem dano direto à saúde.
};

// Textos de aviso: dizem a causa e o que fazer.
export const MESSAGES = {
  sede:    { aviso: 'Você está com sede. Tem um bebedouro na praça.',
             critico: 'Sede forte. Sem beber água, sua saúde vai começar a cair.' },
  fome:    { aviso: 'A fome está apertando. Dá para achar mangas embaixo da árvore do canteiro, na praça.',
             critico: 'Fome forte. Sem comer, a saúde cai e você cansa mais rápido.' },
  energia: { aviso: 'Você está cansado. Sentar num banco ou dormir ajuda.',
             critico: 'Exausto: não dá mais para correr. Procure onde dormir: o barraco sob o viaduto ou a marquise da área de descanso.' },
  saude:   { aviso: 'Sua saúde está caindo', critico: 'Sua saúde está muito baixa' },
};

export const CAUSE_TEXT = { sede: 'falta de água', fome: 'falta de comida', exaustao: 'exaustão', cigarro: 'cigarro' };

// 11.7a V3: substâncias. Plano em docs/PLANO_11.7a.md (D5 e D7). Todo efeito custa mais do que dá; nada é necessário para progredir.
export const SUBST = {
  cigarro: {
    saude: 0.3,              // cada cigarro tira um pouco de saúde (causa "cigarro")
    dep: 6,                  // dependência (0..100) que cada cigarro soma
    depDecayPerDay: 10,      // e que cai por dia sem fumar (de 30 a 0 em 3 dias)
    fomeHours: 1, fomeMult: 0.6,   // por 1 h a fome cai mais devagar
    fissuraDep: 30, fissuraHours: 8, fissuraEnergyMult: 1.15,   // com dependência > 30, 8 h sem fumar dá fissura: cansa mais
  },
};

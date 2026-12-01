import { LevelDefinition } from './types';

/**
 * Layout legend (11 columns per row):
 * '.' = empty
 * '1' = 1 HP standard brick
 * '2' = 2 HP reinforced brick
 * '3' = 3 HP armored brick
 * '4' = 4 HP titanium brick
 * '5' = 5 HP obsidian brick
 * '6' = 6 HP citadel brick
 * 'B' = Explosive seal brick (1 HP, damages 3x3 neighbors including steel)
 * 'P' = Kagune crystal brick (1 HP, guaranteed power-up drop)
 * 'S' = Indestructible steel block (broken only by Explosion or Kakuja Fireball)
 */
export const LEVELS: LevelDefinition[] = [
  {
    id: 1,
    name: 'Anteiku Gecesi',
    subtitle: '20. Bölge çatılarındaki ilk beton duvarları yar.',
    ballSpeed: 520,
    paddleWidth: 132,
    powerUpChance: 0.3,
    layout: [
      '22223332222',
      '22P22222P22',
      '23222322232',
      '12221P12221',
      '11221112211',
    ],
  },
  {
    id: 2,
    name: '20. Bölge Sokakları',
    subtitle: 'Zırhlı mühür blokları ve patlayıcı tuzaklar devrede.',
    ballSpeed: 560,
    paddleWidth: 126,
    powerUpChance: 0.28,
    layout: [
      '..2234322..',
      '.2333P3332.',
      '23B34443B32',
      '.233333332.',
      '..2P222P2..',
      '...22222...',
    ],
  },
  {
    id: 3,
    name: 'Aogiri Sığınağı',
    subtitle: 'İkiz kulelerin arasından sekerek savunmayı çökert.',
    ballSpeed: 600,
    paddleWidth: 122,
    powerUpChance: 0.27,
    layout: [
      '4443...3444',
      '3P33.2.33P3',
      '3B33.P.33B3',
      '3333.3.3333',
      '2222.2.2222',
      'SS22...22SS',
    ],
  },
  {
    id: 4,
    name: 'CCG Barikatı',
    subtitle: 'Quinque çeliğinin arkasındaki yüksek canlı blokları avla.',
    ballSpeed: 640,
    paddleWidth: 118,
    powerUpChance: 0.27,
    layout: [
      '23453P35432',
      '3B3334333B3',
      'SS.33433.SS',
      '.23P3B3P32.',
      '.SS.333.SS.',
      '..2222222..',
    ],
  },
  {
    id: 5,
    name: 'Cochlea Demir Kapısı',
    subtitle: 'Obsidyen ve titanyum hücrelerle örülü ağır hapishane suru.',
    ballSpeed: 680,
    paddleWidth: 114,
    powerUpChance: 0.26,
    layout: [
      '55544P44555',
      '433B454B334',
      '4P4435344P4',
      '33S33B33S33',
      '22233333222',
      'S.222P222.S',
    ],
  },
  {
    id: 6,
    name: 'Baykuş Çekirdeği',
    subtitle: '6 canlı hisar bloklarıyla korunan karanlık çekirdeğe ulaş.',
    ballSpeed: 720,
    paddleWidth: 110,
    powerUpChance: 0.26,
    layout: [
      '..456P654..',
      '.43S4B4S34.',
      '433B565B334',
      '3P3S4B4S3P3',
      '.333343333.',
      '..222P222..',
      '...S222S...',
    ],
  },
  {
    id: 7,
    name: 'Kanlı Ay: Son Savaş',
    subtitle: '6 canlı dev hisar duvarları ve tam tempo final karşılaşması.',
    ballSpeed: 760,
    paddleWidth: 106,
    powerUpChance: 0.28,
    layout: [
      '65S56P65S56',
      '5B4466644B5',
      '44P34B43P44',
      '4S3335333S4',
      '333B3P3B333',
      '23332223332',
      'S.2222222.S',
    ],
  },
];

export function computeLevelWallHp(levelIndex: number): number {
  const def = LEVELS[levelIndex];
  if (!def) return 0;
  let sum = 0;
  for (const row of def.layout) {
    for (const ch of row) {
      if (ch === '1' || ch === 'B' || ch === 'P') sum += 1;
      else if (ch === '2') sum += 2;
      else if (ch === '3') sum += 3;
      else if (ch === '4') sum += 4;
      else if (ch === '5') sum += 5;
      else if (ch === '6') sum += 6;
    }
  }
  return sum;
}

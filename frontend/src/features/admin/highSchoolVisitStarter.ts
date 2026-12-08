import type { HighSchoolVisit } from '../../../../shared/organization-content';
import { listMedia, mediaPath, uploadMedia } from './cmsApi';
import reciprocatingLight from './assets/nycueesa-visit-reciprocating-light.png';
import soundLevelMeter from './assets/nycueesa-visit-sound-level-meter.png';

const starterProjects = [
  {
    name: '往復式警示燈',
    authors: '張量、謝承祐',
    filename: 'nycueesa-visit-reciprocating-light.png',
    asset: reciprocatingLight,
    alt: '印有 Digital Reciprocating Light 字樣的往復式警示燈電路板',
  },
  {
    name: '分貝計',
    authors: '吳承桓、濮柏宇',
    filename: 'nycueesa-visit-sound-level-meter.png',
    asset: soundLevelMeter,
    alt: '有麥克風與一列 LED 的分貝計電路板',
  },
];

export async function prepareHighSchoolVisit(): Promise<HighSchoolVisit> {
  const scope = { departmentId: 'technical' };
  const { items } = await listMedia(scope);
  const projects: HighSchoolVisit['projects'] = [];

  for (const { name, authors, filename, asset, alt } of starterProjects) {
    let media = items.find((item) => item.originalName === filename && !item.revokedAt);
    if (!media) {
      const response = await fetch(asset);
      if (!response.ok) throw new Error(`讀取${name}的首版照片失敗，請重試。`);
      const file = new File([await response.blob()], filename, { type: 'image/png' });
      media = await uploadMedia(scope, file);
    }
    projects.push({ name, authors, photo: { src: mediaPath(media), alt }, videoUrl: '' });
  }

  return {
    showInHeader: true,
    projects,
    schedule: [
      { label: '電機系主管介紹', minutes: 60 },
      { label: '基本電子元件介紹', minutes: 30 },
      { label: '焊接實做', minutes: 60 },
    ],
    scheduleNote: '參訪時間可彈性調整。如需增減時間，請和系學會負責人討論。',
    feePerPerson: 200,
    feedback: '心得內容整理中。',
    contactEmail: 'nycu.xueshubu@gmail.com',
    departmentOffice: '',
    photos: [],
  };
}

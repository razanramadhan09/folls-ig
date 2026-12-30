import type { IgAccount, Snapshot } from '../types/instagram';

function makeAccount(username: string, daysAgo: number, offsetSec = 0): IgAccount {
  const nowSec = Math.floor(Date.now() / 1000);
  return {
    username,
    href: `https://www.instagram.com/${username}/`,
    timestamp: nowSec - daysAgo * 86400 + offsetSec,
  };
}

/**
 * Generates two realistic snapshots ("2 Minggu Lalu" and "Hari Ini")
 * so visitors can explore stats, virtualized tables, whitelist, and snapshot diffing in one click.
 */
export function createDemoSnapshots(): {
  older: Snapshot;
  newer: Snapshot;
} {
  const now = Date.now();
  const twoWeeksAgo = now - 14 * 86400 * 1000;

  const mutualUsernames = [
    'nadia.prameswari',
    'bagas_pratama',
    'citra.lestari99',
    'dimas.setiawan',
    'farah.azzahra',
    'gilang_ramadhan',
    'hana.kurniawan',
    'ilham.fauzi',
    'jihan_putri',
    'kevin.wijaya',
    'larasati.dew',
    'maulana_rizky',
    'nabila.salsabila',
    'oscar_hidayat',
    'putri.amelia',
    'rafi_akbar',
    'salsa.maharani',
    'tiara_anggraini',
    'nisa.studio',
    'danu.wicaksono',
    'amelia.senja',
    'bintang_pradipta',
  ];

  const recentUnfollowers = [
    'dika.archival',
    'rachel_vibes',
    'rendy.frames',
    'viona.atelier',
    'bima_skate',
  ];

  const newFollowers = [
    'alifia.reads',
    'yoga_kopi',
    'karenina.art',
    'fajar.dev',
  ];

  const notFollowingBackPublic = [
    'najwashihab',
    'raditya_dika',
    'kopikenangan.id',
    'folkative',
    'tasyafarasya',
    'jeromepolin',
    'windahbasudara',
    'ariefmuhammad',
    'reza.snap',
    'melisa.travel',
    'seni.nusantara',
    'arsitektur.id',
  ];

  const persistentFans = [
    'toko_sneakers.bdg',
    'desain.minimalis',
    'catatan.senja',
    'kuliner_jaksel',
    'ruang.keramik',
    'studio.porselen',
  ];

  const unfollowedByMe = ['akun_promo_lama', 'arsip.barang2021'];
  const newFollowing = ['kinfolk.journal', 'cerealmag', 'monocle.id'];

  const pendingRequests = ['aura.private', 'galih_locked', 'shinta.secret'];

  const olderFollowers: IgAccount[] = [
    ...mutualUsernames.map((u, i) => makeAccount(u, 220 - i * 6, i * 17)),
    ...recentUnfollowers.map((u, i) => makeAccount(u, 96 - i * 9, i * 29)),
    ...persistentFans.map((u, i) => makeAccount(u, 70 - i * 7, i * 13)),
  ];

  const newerFollowers: IgAccount[] = [
    ...mutualUsernames.map((u, i) => makeAccount(u, 220 - i * 6, i * 17)),
    ...newFollowers.map((u, i) => makeAccount(u, 11 - i * 2, i * 31)),
    ...persistentFans.map((u, i) => makeAccount(u, 70 - i * 7, i * 13)),
  ];

  const olderFollowing: IgAccount[] = [
    ...mutualUsernames.map((u, i) => makeAccount(u, 225 - i * 6, i * 17)),
    ...recentUnfollowers.map((u, i) => makeAccount(u, 98 - i * 9, i * 29)),
    ...notFollowingBackPublic.map((u, i) => makeAccount(u, 160 - i * 8, i * 23)),
    ...unfollowedByMe.map((u, i) => makeAccount(u, 300 - i * 15, i * 11)),
  ];

  const newerFollowing: IgAccount[] = [
    ...mutualUsernames.map((u, i) => makeAccount(u, 225 - i * 6, i * 17)),
    ...recentUnfollowers.slice(0, 3).map((u, i) => makeAccount(u, 98 - i * 9, i * 29)),
    ...notFollowingBackPublic.map((u, i) => makeAccount(u, 160 - i * 8, i * 23)),
    ...newFollowing.map((u, i) => makeAccount(u, 9 - i * 3, i * 19)),
  ];

  const older: Snapshot = {
    id: `demo_older_${twoWeeksAgo}`,
    label: '2 Minggu Lalu',
    createdAt: twoWeeksAgo,
    followers: olderFollowers,
    following: olderFollowing,
    pendingRequests: [],
    detectedFiles: ['followers_1.json', 'following.json'],
    warnings: [],
  };

  const newer: Snapshot = {
    id: `demo_newer_${now}`,
    label: 'Hari Ini',
    createdAt: now,
    followers: newerFollowers,
    following: newerFollowing,
    pendingRequests: pendingRequests.map((u, i) => makeAccount(u, 18 - i * 4, i * 7)),
    detectedFiles: ['followers_1.json', 'following.json', 'pending_follow_requests.json'],
    warnings: [],
  };

  return { older, newer };
}

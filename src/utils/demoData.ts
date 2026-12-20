import type { InstagramAccount, SnapshotRecord } from '../types/instagram';

function makeAcc(username: string, daysAgo: number, offsetSec = 0): InstagramAccount {
  const nowSec = Math.floor(Date.now() / 1000);
  return {
    username,
    href: `https://www.instagram.com/${username}/`,
    timestamp: nowSec - daysAgo * 86400 + offsetSec,
  };
}

/**
 * Generates two realistic demo snapshots (14 days ago vs today) demonstrating:
 * - Unfollow (active in following, gone from followers)
 * - Deactivated / Blocked (mutual vanished from both followers & following)
 * - Renamed username (identical follow timestamp matched to a new handle)
 * - Uncertain (non-mutual fan disappeared from followers)
 * - New followers, Not Following Back, Fans, Mutuals, Pending Requests
 */
export function generateDemoSnapshots(): {
  previous: SnapshotRecord;
  current: SnapshotRecord;
} {
  const now = Date.now();
  const fourteenDaysAgo = now - 14 * 86400 * 1000;
  const renameTimestamp = Math.floor(now / 1000) - 112 * 86400 + 341;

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
  ];

  // 1. Likely unfollowed: were mutuals, still in current following, gone from current followers
  const likelyUnfollowedList = [
    'dika.ghosting',
    'rachel_vibes',
    'rendy.photography',
  ];

  // 2. Deactivated or blocked: were mutuals, vanished from BOTH followers and following
  const deactivatedOrBlockedList = [
    'viona.hiatus',
    'bima_nonaktif',
  ];

  // 3. Uncertain: was a fan (not in following), gone from followers
  const vanishedFan = makeAcc('aldi.random', 64, 17);

  // 4. Renamed: exact same follow timestamp
  const renamedOld: InstagramAccount = {
    username: 'nisa_lama',
    href: 'https://www.instagram.com/nisa_lama/',
    timestamp: renameTimestamp,
  };
  const renamedNew: InstagramAccount = {
    username: 'nisa.studio',
    href: 'https://www.instagram.com/nisa.studio/',
    timestamp: renameTimestamp,
  };

  // New followers in the last 14 days
  const newFollowersList = [
    'alifia.reads',
    'yoga_kopi',
    'karenina.art',
    'fajar.dev',
  ];

  // Accounts you follow, they don't follow back
  const notFollowingBackOnly = [
    'kopikenangan.id',
    'najwashihab',
    'raditya_dika',
    'ariefmuhammad',
    'folkative',
    'tasyafarasya',
    'jeromepolin',
    'windahbasudara',
    'reza.snap',
    'melisa.travel',
  ];

  // Fans (they follow you, you don't follow them)
  const persistentFans = [
    'toko_sneakers.bdg',
    'desain.minimalis',
    'catatan.senja',
    'kuliner_jaksel',
  ];

  const pendingList = [
    'aura.private',
    'galih_locked',
    'shinta.secret',
  ];

  const prevFollowers: InstagramAccount[] = [
    ...mutualUsernames.map((u, i) => makeAcc(u, 180 - i * 6, i * 13)),
    ...likelyUnfollowedList.map((u, i) => makeAcc(u, 95 - i * 10, i * 29)),
    ...deactivatedOrBlockedList.map((u, i) => makeAcc(u, 75 - i * 11, i * 41)),
    renamedOld,
    vanishedFan,
    ...persistentFans.map((u, i) => makeAcc(u, 55 - i * 7, i * 19)),
  ];

  const currFollowers: InstagramAccount[] = [
    ...mutualUsernames.map((u, i) => makeAcc(u, 180 - i * 6, i * 13)),
    renamedNew,
    ...newFollowersList.map((u, i) => makeAcc(u, 12 - i * 2, i * 31)),
    ...persistentFans.map((u, i) => makeAcc(u, 55 - i * 7, i * 19)),
  ];

  const prevFollowing: InstagramAccount[] = [
    ...mutualUsernames.map((u, i) => makeAcc(u, 185 - i * 6, i * 13)),
    ...likelyUnfollowedList.map((u, i) => makeAcc(u, 96 - i * 10, i * 29)),
    ...deactivatedOrBlockedList.map((u, i) => makeAcc(u, 76 - i * 11, i * 41)),
    renamedOld,
    ...notFollowingBackOnly.slice(0, 8).map((u, i) => makeAcc(u, 120 - i * 8, i * 23)),
  ];

  const currFollowing: InstagramAccount[] = [
    ...mutualUsernames.map((u, i) => makeAcc(u, 185 - i * 6, i * 13)),
    ...likelyUnfollowedList.map((u, i) => makeAcc(u, 96 - i * 10, i * 29)),
    renamedNew,
    ...notFollowingBackOnly.map((u, i) => makeAcc(u, 120 - i * 7, i * 23)),
  ];

  const previous: SnapshotRecord = {
    id: `demo_prev_${fourteenDaysAgo}`,
    label: 'Demo — 14 Hari Lalu',
    createdAt: fourteenDaysAgo,
    followers: prevFollowers,
    following: prevFollowing,
    pendingRequests: [],
    recentlyUnfollowedByYou: [],
    sourceFormat: 'demo',
  };

  const current: SnapshotRecord = {
    id: `demo_curr_${now}`,
    label: 'Demo — Hari Ini',
    createdAt: now,
    followers: currFollowers,
    following: currFollowing,
    pendingRequests: pendingList.map((u, i) => makeAcc(u, 20 - i * 5)),
    recentlyUnfollowedByYou: [makeAcc('mantan_akun_lama', 30)],
    sourceFormat: 'demo',
  };

  return { previous, current };
}

/** 아이 만 나이별 엄빠 칭호 — +0 응애 초보 엄빠(0살)부터 +20 전설의 육아신(20살)까지 */
export interface Stage {
  /** 아이 만 나이 */
  level: number;
  title: string;
  /** 도감 설명 (B급 진지함) */
  desc: string;
  /** 도감 스펙 한 줄 */
  stat: string;
  /** 낙서 번호 (components/Doodle.tsx) */
  doodle: number;
}

export const STAGES: Stage[] = [
  { level: 0, doodle: 0, title: '응애 초보 엄빠', desc: '기저귀 앞뒤 구분 불가. 아기보다 많이 운다.', stat: '멘탈 방어력 0' },
  { level: 1, doodle: 6, title: '이유식 셰프', desc: '3시간 만든 이유식, 3초 만에 바닥이 먼저 시식.', stat: '요리 의욕 -15' },
  { level: 2, doodle: 9, title: '"안 돼" 래퍼', desc: '분당 "안 돼" 120회. 라임까지 맞춘다.', stat: '랩 속도 +40' },
  { level: 3, doodle: 8, title: '레고 지뢰 탐지기', desc: '새벽에 블록을 밟아도 비명을 삼킨다.', stat: '발바닥 방어 +30' },
  { level: 4, doodle: 10, title: '"왜?" 방어전 전문가', desc: '"왜?" 47연타까지 방어. 마지막 필살기는 "원래 그래".', stat: '인내심 +50' },
  { level: 5, doodle: 11, title: '"딱 한 편만" 협상가', desc: '"한 편만"의 국제법적 해석에 정통하다.', stat: '협상력 +55' },
  { level: 6, doodle: 13, title: '마트 드러눕기 진압반', desc: '장난감 코너 앞 드러눕기 시위를 30초 안에 해산시킨다.', stat: '위기 대응 +70' },
  { level: 7, doodle: 15, title: '등교 전쟁 사령관', desc: '8시 40분, 양말 두 짝과 실내화 가방을 동시에 챙기는 기적.', stat: '지휘력 +90' },
  { level: 8, doodle: 16, title: '만들기 숙제 대리인', desc: '숙제의 80%를 아무도 모르게 완성한다. 선생님은 안다.', stat: '손재주 +100' },
  { level: 9, doodle: 14, title: '공룡·곤충 박사', desc: '파키케팔로사우루스는 발음하는데 본인 이름은 가끔 까먹는다.', stat: '쓸데없는 지식 +80' },
  { level: 10, doodle: 21, title: '학원 셔틀 기사', desc: '피아노→태권도→수학 3연속 픽업. 내비보다 빠르다.', stat: '주행거리 +9999' },
  { level: 11, doodle: 7, title: '식은 커피 소믈리에', desc: '따뜻한 커피의 맛을 잊은 지 오래. 미지근함이 곧 향이다.', stat: '카페인 내성 MAX' },
  { level: 12, doodle: 22, title: '방문 노크 3단계 인증자', desc: '노크 → "들어가도 돼?" → 대답 대기 30초. 그래도 거절당함.', stat: '사생활 존중 +100' },
  { level: 13, doodle: 17, title: '사춘기 무음모드 해독가', desc: '"응", "아니", "몰라" 세 단어로 대화를 성립시킨다.', stat: '독심술 +120' },
  { level: 14, doodle: 18, title: '치킨 다리 양보의 신', desc: '다리 두 개를 넘기고도 웃을 수 있다. 진짜로.', stat: '내려놓음 +150' },
  { level: 15, doodle: 23, title: '시험기간 야식 배달부', desc: '밤 12시, 방문 앞에 라면을 두고 조용히 사라진다.', stat: '은신 +200' },
  { level: 16, doodle: 24, title: '새벽 독서실 픽업 기사', desc: '새벽 1시 독서실 앞 대기. 옆 차 엄빠들과 눈인사 동맹.', stat: '야간 운전 +250' },
  { level: 17, doodle: 25, title: '입시 설명회 개근상', desc: '설명회 자료만 30kg. 정작 본인은 아직 진로 고민 중.', stat: '정보력 +300' },
  { level: 18, doodle: 26, title: '수능 도시락 장인', desc: '소화 잘 되는 메뉴로 3년 연구. 보온 도시락 장인 등극.', stat: '정성 MAX' },
  { level: 19, doodle: 19, title: '인간 용돈 ATM', desc: '카드를 꺼내는 손이 0.2초. 잔고는 0원.', stat: '지갑 방어력 -999' },
  { level: 20, doodle: 20, title: '전설의 육아신', desc: '아이가 "엄빠 덕분이야"라고 말했다. (진짜로!)', stat: '모든 능력치 ∞' },
];

export const MAX_LEVEL = STAGES.length - 1;

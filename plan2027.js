const OT_BOOKS = [
  ["창세기", 50], ["출애굽기", 40], ["레위기", 27], ["민수기", 36], ["신명기", 34],
  ["여호수아", 24], ["사사기", 21], ["룻기", 4], ["사무엘상", 31], ["사무엘하", 24],
  ["열왕기상", 22], ["열왕기하", 25], ["역대상", 29], ["역대하", 36], ["에스라", 10],
  ["느헤미야", 13], ["에스더", 10], ["욥기", 42], ["잠언", 31], ["전도서", 12],
  ["아가", 8], ["이사야", 66], ["예레미야", 52], ["예레미야애가", 5], ["에스겔", 48],
  ["다니엘", 12], ["호세아", 14], ["요엘", 3], ["아모스", 9], ["오바댜", 1],
  ["요나", 4], ["미가", 7], ["나훔", 3], ["하박국", 3], ["스바냐", 3],
  ["학개", 2], ["스가랴", 14], ["말라기", 4]
];

const NT_BOOKS = [
  ["마태복음", 28], ["마가복음", 16], ["누가복음", 24], ["요한복음", 21], ["사도행전", 28],
  ["로마서", 16], ["고린도전서", 16], ["고린도후서", 13], ["갈라디아서", 6], ["에베소서", 6],
  ["빌립보서", 4], ["골로새서", 4], ["데살로니가전서", 5], ["데살로니가후서", 3],
  ["디모데전서", 6], ["디모데후서", 4], ["디도서", 3], ["빌레몬서", 1], ["히브리서", 13],
  ["야고보서", 5], ["베드로전서", 5], ["베드로후서", 3], ["요한일서", 5], ["요한이서", 1],
  ["요한삼서", 1], ["유다서", 1], ["요한계시록", 22]
];

function expandChapters(books) {
  const list = [];
  books.forEach(([name, count]) => {
    for (let i = 1; i <= count; i++) list.push({ book: name, chapter: i });
  });
  return list;
}

const ALL_OT = expandChapters(OT_BOOKS);
const ALL_NT = expandChapters(NT_BOOKS);

function getPlanForDay(dayOfYear) {
  const idx = Math.max(0, Math.min(364, dayOfYear - 1));
  const otStart = Math.floor((idx * ALL_OT.length) / 365);
  const otEnd = Math.floor(((idx + 1) * ALL_OT.length) / 365);
  const otSlice = ALL_OT.slice(otStart, otEnd);
  const ntItem = ALL_NT[idx % ALL_NT.length];
  const psChapter = (idx % 150) + 1;

  const formatRange = (items) => {
    if (items.length === 0) return "";
    const first = items[0];
    const last = items[items.length - 1];
    if (first.book === last.book) {
      return first.chapter === last.chapter
        ? `${first.book} ${first.chapter}장`
        : `${first.book} ${first.chapter}~${last.chapter}장`;
    }
    return `${first.book} ${first.chapter}장 ~ ${last.book} ${last.chapter}장`;
  };

  return {
    day: idx + 1,
    otTitle: formatRange(otSlice),
    otChapters: otSlice,
    ntTitle: `${ntItem.book} ${ntItem.chapter}장`,
    ntChapters: [ntItem],
    psTitle: `시편 ${psChapter}편`,
    psChapters: [{ book: "시편", chapter: psChapter }]
  };
}

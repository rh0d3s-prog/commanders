// Hero roster: the first 25 U.S. presidents.
// abilities: [title, description]. The LAST ability is the hero's ULT (biggest impact).
// Descriptions never contain the hero's own name, so they can be used as quiz clues.
const ACTS = [
  { id: 1, name: "The Founders",    sub: "1789 – 1825", color: "#f5b642", heroes: [1, 2, 3, 4, 5] },
  { id: 2, name: "Growing Pains",   sub: "1825 – 1845", color: "#3fd0c9", heroes: [6, 7, 8, 9, 10] },
  { id: 3, name: "House Divided",   sub: "1845 – 1861", color: "#b07cff", heroes: [11, 12, 13, 14, 15] },
  { id: 4, name: "War & Rebuild",   sub: "1861 – 1881", color: "#ff5d6c", heroes: [16, 17, 18, 19, 20] },
  { id: 5, name: "The Gilded Age",  sub: "1881 – 1901", color: "#9be15d", heroes: [21, 22, 23, 24, 25] },
];

const HEROES = [
  { n: 1, name: "George Washington", short: "Washington", nick: "Father of His Country", faction: "No Party",
    start: "1789-04-30", end: "1797-03-04",
    abilities: [
      ["Unanimous Pick", "Got the vote of every single elector, twice. Nobody else has ever done that."],
      ["First Cabinet", "Built the first team of presidential advisers, including Thomas Jefferson and Alexander Hamilton."],
      ["Neutral Stance", "Kept the young country out of a war between Britain and France (1793)."],
      ["Whiskey Rebellion", "Sent troops in 1794 to stop farmers rebelling against a whiskey tax. Federal laws had to be followed."],
      ["Two-Term Tradition", "Stepped down after 8 years, starting the two-term tradition, and warned against political parties in his Farewell Address."],
    ],
    passive: "He never lived in the White House; it wasn’t finished yet. His false teeth weren’t wood either: they were made of ivory, metal, and human and animal teeth." },

  { n: 2, name: "John Adams", short: "J. Adams", nick: "Atlas of Independence", faction: "Federalist",
    start: "1797-03-04", end: "1801-03-04",
    abilities: [
      ["White House Move-In", "First president to live in the White House, moving in during 1800."],
      ["Navy Builder", "Created the Department of the Navy (1798) and built more warships."],
      ["Alien & Sedition Acts", "Signed unpopular 1798 laws that made harsh criticism of the government a crime."],
      ["Peace with France", "Avoided a full war with France during the “Quasi-War” and made peace in 1800, even though it cost him popularity."],
    ],
    passive: "He and Thomas Jefferson died on the same day: July 4, 1826, exactly 50 years after the Declaration of Independence." },

  { n: 3, name: "Thomas Jefferson", short: "Jefferson", nick: "Sage of Monticello", faction: "Democratic-Republican",
    start: "1801-03-04", end: "1809-03-04",
    abilities: [
      ["Lewis & Clark", "Sent Lewis and Clark to explore the West all the way to the Pacific Ocean (1804–1806)."],
      ["Barbary War", "Sent the Navy to fight North African pirates who were attacking American ships."],
      ["Embargo Act", "Stopped trade with other countries in 1807 to avoid war, but it hurt American businesses."],
      ["Import Ban", "Signed a law banning the import of enslaved people from abroad, starting in 1808."],
      ["Louisiana Purchase", "Bought a huge territory from France in 1803 for about $15 million and doubled the size of the country."],
    ],
    passive: "He wrote the Declaration of Independence, and later sold his own books to restart the Library of Congress." },

  { n: 4, name: "James Madison", short: "Madison", nick: "Father of the Constitution", faction: "Democratic-Republican",
    start: "1809-03-04", end: "1817-03-04",
    abilities: [
      ["War of 1812", "Asked Congress to declare war on Britain in 1812, the first U.S. declaration of war."],
      ["Capital Burned", "British troops burned the White House in 1814. The First Lady, Dolley, saved George Washington’s portrait."],
      ["Star-Spangled Banner", "The poem that became the national anthem was written during this war, in 1814."],
      ["Second National Bank", "Signed the charter for the Second Bank of the United States in 1816."],
      ["Treaty of Ghent", "Ended the War of 1812 with a peace treaty. America stayed independent and came out proud."],
    ],
    passive: "At 5 feet 4 inches, he was the shortest president, but he did a huge share of the work on the Constitution." },

  { n: 5, name: "James Monroe", short: "Monroe", nick: "The Last Cocked Hat", faction: "Democratic-Republican",
    start: "1817-03-04", end: "1825-03-04",
    abilities: [
      ["Era of Good Feelings", "Led a calm time with only one main political party and less fighting."],
      ["Florida Deal", "Got Florida from Spain in a treaty (1819)."],
      ["Missouri Compromise", "Signed the 1820 deal: Missouri joined as a slave state, Maine as a free state, and a line was drawn for future states."],
      ["Monroe Doctrine", "Warned European countries in 1823 to stop starting new colonies in the Americas."],
    ],
    passive: "He was the third president to die on July 4th! Monrovia, the capital of Liberia in Africa, is named after him." },

  { n: 6, name: "John Quincy Adams", short: "J.Q. Adams", nick: "Old Man Eloquent", faction: "Democratic-Republican",
    start: "1825-03-04", end: "1829-03-04",
    abilities: [
      ["House Decision", "Won the 1824 election after no candidate got a majority, so the House of Representatives picked the winner."],
      ["Roads & Canals", "Pushed for roads, canals, and even a national observatory to help the country grow."],
      ["Erie Canal Opens", "The Erie Canal opened in 1825, connecting the Great Lakes to the Atlantic Ocean."],
      ["Tariff of Abominations", "Signed a high tax on imported goods (1828) that angry Southerners called the “Tariff of Abominations.”"],
    ],
    passive: "He was the first son of a president to become president, and he liked swimming in the Potomac River early in the morning." },

  { n: 7, name: "Andrew Jackson", short: "Jackson", nick: "Old Hickory", faction: "Democratic",
    start: "1829-03-04", end: "1837-03-04",
    abilities: [
      ["Common Man", "First president from west of the Appalachian Mountains. People saw him as a champion of ordinary folks."],
      ["Bank War", "Vetoed the Second Bank of the United States, saying it gave rich people too much power."],
      ["Nullification Crisis", "Stood up to South Carolina in 1832 when it tried to ignore a federal tax law."],
      ["Indian Removal Act", "Signed the 1830 law that forced Native American nations off their lands. It led to the tragic Trail of Tears."],
    ],
    passive: "He survived the first assassination attempt on a president in 1835, when both of the attacker’s pistols misfired." },

  { n: 8, name: "Martin Van Buren", short: "Van Buren", nick: "The Little Magician", faction: "Democratic",
    start: "1837-03-04", end: "1841-03-04",
    abilities: [
      ["Born American", "First president born a U.S. citizen. Everyone before him was born a British subject."],
      ["Panic of 1837", "A huge money crisis began weeks after he took office and caused years of hard times."],
      ["Independent Treasury", "Set up a system (1840) to keep the government’s money in its own treasury instead of private banks."],
      ["Trail of Tears", "The U.S. Army forced the Cherokee Nation from their homes in 1838. Thousands died on the journey west."],
    ],
    passive: "His nickname “Old Kinderhook” helped make the word “OK” popular!" },

  { n: 9, name: "William Henry Harrison", short: "W.H. Harrison", nick: "Old Tippecanoe", faction: "Whig",
    start: "1841-03-04", end: "1841-04-04",
    abilities: [
      ["Catchy Campaign", "Won with the famous slogan “Tippecanoe and Tyler Too!”"],
      ["Longest Speech", "Gave the longest inauguration speech ever, almost 2 hours long, on a cold, wet day."],
      ["First to Die in Office", "Became the first president to die while in office."],
      ["31-Day Presidency", "Served only 31 days, the shortest presidency in history."],
    ],
    passive: "He was the grandfather of Benjamin Harrison, hero #23." },

  { n: 10, name: "John Tyler", short: "Tyler", nick: "His Accidency", faction: "Whig → No Party",
    start: "1841-04-04", end: "1845-03-04",
    abilities: [
      ["The Precedent", "First vice president to take over after a president died. He insisted he was the real president, not just “acting.”"],
      ["Cabinet Walkout", "Vetoed bank bills so often that nearly his whole cabinet quit in 1841."],
      ["Maine Border Treaty", "Settled the border between Maine and Canada with Britain (1842)."],
      ["Texas Annexation", "Signed the plan to add Texas to the United States just days before leaving office (1845)."],
    ],
    passive: "He had 15 children, more than any other president, and two of his grandsons were still alive in the 2020s!" },

  { n: 11, name: "James K. Polk", short: "Polk", nick: "Young Hickory", faction: "Democratic",
    start: "1845-03-04", end: "1849-03-04",
    abilities: [
      ["Texas Joins", "Texas officially became the 28th state in December 1845."],
      ["Oregon Treaty", "Split the Oregon Territory with Britain in 1846, gaining what became Oregon, Washington, and Idaho."],
      ["Mexican–American War", "Led the U.S. in a war with Mexico (1846–1848)."],
      ["Mexican Cession", "Gained California and the Southwest after the war, stretching the nation to the Pacific."],
    ],
    passive: "He promised to serve only one term and kept his word. Gold was discovered in California while he was president!" },

  { n: 12, name: "Zachary Taylor", short: "Taylor", nick: "Old Rough and Ready", faction: "Whig",
    start: "1849-03-04", end: "1850-07-09",
    abilities: [
      ["War Hero", "Became famous as a general in the Mexican–American War before being elected."],
      ["Never Voted", "Had never voted in a presidential election before he ran himself!"],
      ["Free California", "Wanted California to join as a free state (no slavery) and stood up to threats from the South."],
      ["Canal Treaty", "Agreed with Britain in 1850 that neither country would control a future canal across Central America."],
    ],
    passive: "He died after about 16 months in office. His old war horse, Old Whitey, grazed on the White House lawn." },

  { n: 13, name: "Millard Fillmore", short: "Fillmore", nick: "The Last Whig", faction: "Whig",
    start: "1850-07-09", end: "1853-03-04",
    abilities: [
      ["Surprise Promotion", "Became president in 1850 when the president before him died."],
      ["Open Japan", "Sent Commodore Matthew Perry with warships to open trade with Japan."],
      ["Fugitive Slave Act", "Signed a law forcing people in free states to help capture people escaping slavery. It made many Northerners furious."],
      ["Compromise of 1850", "Signed a set of laws that admitted California as a free state and tried to calm the fight over slavery."],
    ],
    passive: "He and his wife Abigail started the first permanent library in the White House. He was the last Whig president." },

  { n: 14, name: "Franklin Pierce", short: "Pierce", nick: "Handsome Frank", faction: "Democratic",
    start: "1853-03-04", end: "1857-03-04",
    abilities: [
      ["Gadsden Purchase", "Bought land from Mexico in 1853 for a railroad route. It’s now southern Arizona and New Mexico."],
      ["Japan Treaty", "Signed the first U.S. treaty with Japan in 1854, opening its ports to American ships."],
      ["Bleeding Kansas", "Violent fighting broke out in Kansas over whether it would allow slavery."],
      ["Kansas–Nebraska Act", "Signed the 1854 law letting settlers vote on slavery in new territories, which undid the Missouri Compromise."],
    ],
    passive: "He’s the only president who kept the exact same cabinet for all four years." },

  { n: 15, name: "James Buchanan", short: "Buchanan", nick: "The Bachelor President", faction: "Democratic",
    start: "1857-03-04", end: "1861-03-04",
    abilities: [
      ["Dred Scott Ruling", "Two days after he took office, the Supreme Court ruled that Black Americans could not be citizens. He supported that terrible decision."],
      ["Panic of 1857", "Another money crisis hit the country and closed banks and businesses."],
      ["Three New States", "Minnesota, Oregon, and Kansas became states."],
      ["Secession Begins", "Southern states began leaving the Union in 1860–61. He said that was illegal but did nothing to stop it."],
    ],
    passive: "He’s the only president who never married. His niece, Harriet Lane, served as White House hostess." },

  { n: 16, name: "Abraham Lincoln", short: "Lincoln", nick: "Honest Abe", faction: "Republican",
    start: "1861-03-04", end: "1865-04-15",
    abilities: [
      ["Union Commander", "Led the North through the Civil War to keep the United States together."],
      ["Railroad & Homestead", "Signed laws in 1862 to build the transcontinental railroad and give free land to settlers."],
      ["Gettysburg Address", "Gave a short, famous speech in 1863 (about 270 words) about freedom and equality."],
      ["13th Amendment Push", "Pushed Congress to pass the amendment that ended slavery everywhere in the U.S."],
      ["Emancipation Proclamation", "Declared enslaved people in the Confederate states free on January 1, 1863."],
    ],
    passive: "At 6 feet 4 inches, he was the tallest president, and the only one to hold a patent (for a boat-lifting invention). He was assassinated in April 1865." },

  { n: 17, name: "Andrew Johnson", short: "A. Johnson", nick: "The Tailor President", faction: "National Union",
    start: "1865-04-15", end: "1869-03-04",
    abilities: [
      ["Stepped Up", "Became president after Abraham Lincoln was assassinated."],
      ["Slavery Ends", "The 13th Amendment, ending slavery, became official in December 1865."],
      ["Reconstruction Clash", "Fought Congress over how to rebuild the South and protect formerly enslaved people. Congress overrode many of his vetoes."],
      ["Alaska Purchase", "Bought Alaska from Russia in 1867 for $7.2 million. Critics called it “Seward’s Folly.”"],
      ["First Impeachment", "Became the first president to be impeached (1868). The Senate let him stay by just one vote."],
    ],
    passive: "He never went to school. He worked as a tailor and taught himself to read." },

  { n: 18, name: "Ulysses S. Grant", short: "Grant", nick: "Unconditional Surrender", faction: "Republican",
    start: "1869-03-04", end: "1877-03-04",
    abilities: [
      ["Golden Spike", "The transcontinental railroad was finished in May 1869, connecting East and West."],
      ["15th Amendment", "Helped secure the amendment giving Black men the right to vote (1870)."],
      ["Fighting the KKK", "Used federal power to break up the Ku Klux Klan and protect Black citizens in the South."],
      ["Yellowstone", "Signed the law creating Yellowstone, the world’s first national park, in 1872."],
    ],
    passive: "He was the top Union general who won the Civil War. Some people in his government were caught in money scandals, which hurt his reputation." },

  { n: 19, name: "Rutherford B. Hayes", short: "Hayes", nick: "The Dark Horse", faction: "Republican",
    start: "1877-03-04", end: "1881-03-04",
    abilities: [
      ["One-Vote Victory", "Won the disputed 1876 election by just one electoral vote."],
      ["Railroad Strike", "Sent troops to stop the Great Railroad Strike of 1877, the first nationwide strike."],
      ["Egg Roll & Phone", "Started the White House Easter Egg Roll (1878) and had the first telephone put in the White House."],
      ["End of Reconstruction", "Pulled the last federal troops out of the South in 1877, ending Reconstruction."],
    ],
    passive: "His wife, Lucy, was the first First Lady with a college degree." },

  { n: 20, name: "James A. Garfield", short: "Garfield", nick: "The Preacher President", faction: "Republican",
    start: "1881-03-04", end: "1881-09-19",
    abilities: [
      ["Patronage Fight", "Battled powerful senators over who got to pick government workers, and won."],
      ["Star Route Probe", "Ordered an investigation into officials who stole money from mail delivery routes."],
      ["Bell’s Detector", "After he was shot, inventor Alexander Graham Bell built a metal detector to try to find the bullet."],
      ["200 Days", "Was shot in July 1881 and died in September after only about 200 days as president."],
    ],
    passive: "He was a teacher, a preacher, and a Civil War general, and people said he could write Latin with one hand and Greek with the other at the same time!" },

  { n: 21, name: "Chester A. Arthur", short: "Arthur", nick: "The Gentleman Boss", faction: "Republican",
    start: "1881-09-19", end: "1885-03-04",
    abilities: [
      ["Steel Navy", "Started building a modern Navy with steel warships."],
      ["Chinese Exclusion Act", "Signed an unfair 1882 law that banned Chinese workers from moving to the U.S."],
      ["White House Makeover", "Sold 24 wagonloads of old White House furniture and redecorated in style."],
      ["Civil Service Reform", "Signed the Pendleton Act (1883). Many government jobs now went to people who passed tests, not to friends of politicians."],
    ],
    passive: "He surprised everyone by becoming a reformer. He had once been part of the same “spoils system” he helped end." },

  { n: 22, name: "Grover Cleveland", tag: "1st term", short: "Cleveland (1st)", nick: "Grover the Good", faction: "Democratic",
    start: "1885-03-04", end: "1889-03-04",
    abilities: [
      ["Veto Machine", "Vetoed over 400 bills in one term, more than all earlier presidents combined."],
      ["Statue of Liberty", "Dedicated the Statue of Liberty in New York Harbor in 1886."],
      ["White House Wedding", "The only president to get married in the White House (1886)."],
      ["Interstate Commerce Act", "Signed the 1887 law to regulate railroads, which created the first federal regulatory agency."],
    ],
    passive: "He’s the first president to serve two terms that weren’t back-to-back, so he counts as both #22 and #24!" },

  { n: 23, name: "Benjamin Harrison", short: "B. Harrison", nick: "Little Ben", faction: "Republican",
    start: "1889-03-04", end: "1893-03-04",
    abilities: [
      ["Six New States", "Added six states (North Dakota, South Dakota, Montana, Washington, Idaho, and Wyoming), the most for any president."],
      ["McKinley Tariff", "Signed a very high tax on imported goods in 1890."],
      ["Electric White House", "Had electricity put in the White House, but was so nervous about the switches that he often left the lights on."],
      ["Sherman Antitrust Act", "Signed the 1890 law to stop giant companies (monopolies) from crushing their competition."],
    ],
    passive: "He was the grandson of hero #9, William Henry Harrison." },

  { n: 24, name: "Grover Cleveland", tag: "2nd term", short: "Cleveland (2nd)", nick: "Uncle Jumbo", faction: "Democratic",
    start: "1893-03-04", end: "1897-03-04",
    abilities: [
      ["Pullman Strike", "Sent federal troops to Chicago to end a huge railroad strike in 1894."],
      ["Gold Defense", "Got Congress to repeal a silver-buying law to protect the nation’s gold supply (1893)."],
      ["Hawaii Refusal", "Refused to take over Hawaii after its queen was overthrown with help from Americans."],
      ["Utah Joins", "Utah became the 45th state in 1896."],
      ["Panic of 1893", "Faced one of the worst economic depressions in U.S. history."],
    ],
    passive: "He secretly had surgery on a yacht to remove a tumor from his mouth. The public didn’t find out for 24 years!" },

  { n: 25, name: "William McKinley", short: "McKinley", nick: "The Idol of Ohio", faction: "Republican",
    start: "1897-03-04", end: "1901-09-14",
    abilities: [
      ["Hawaii Annexed", "Made Hawaii part of the United States in 1898."],
      ["Open Door", "Called for an “Open Door” in 1899 so every country could trade fairly with China."],
      ["Gold Standard Act", "Signed the 1900 law making gold the official standard for U.S. money."],
      ["Spanish–American War", "Won a quick war with Spain in 1898, gaining Puerto Rico, Guam, and the Philippines."],
    ],
    passive: "He was assassinated in 1901 in Buffalo, New York, and his vice president, Theodore Roosevelt, took over." },
];

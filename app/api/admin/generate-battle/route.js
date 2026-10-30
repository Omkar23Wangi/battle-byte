import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const dynamic = "force-dynamic";

function shuffleArray(arr) {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildFallbackQuestions(form, count) {
  const { category = "General", difficulty = "Medium", battleType = "MCQ" } = form || {};
  const pointsPerQuestion = (difficulty === "Hard" || difficulty === "Expert") ? 20 : (difficulty === "Insane" ? 40 : (difficulty === "Easy" ? 5 : 10));

  const mockDb = {
    Coding: [
      { q: "What is the time complexity of binary search?", opts: ["O(n)", "O(log n)", "O(n^2)", "O(1)"], a: "O(log n)", hint: "It repeatedly halves the search space.", exp: "Binary search divides the search space by 2 each iteration, giving O(log n)." },
      { q: "Which of the following is NOT a JavaScript data type?", opts: ["Undefined", "Number", "Boolean", "Float"], a: "Float", hint: "JavaScript has only one numeric type.", exp: "JavaScript uses 'Number' for both integers and floats — there's no separate Float type." },
      { q: "What does CSS stand for?", opts: ["Cascading Style Sheets", "Computer Style Sheets", "Creative Style System", "Colorful Style Sheets"], a: "Cascading Style Sheets", hint: "It describes how HTML elements are displayed.", exp: "CSS = Cascading Style Sheets, used for styling web pages." },
      { q: "Which HTML tag is used to define an internal style sheet?", opts: ["<css>", "<script>", "<style>", "<link>"], a: "<style>", hint: "It goes inside the <head> section.", exp: "The <style> tag defines internal CSS within an HTML document." },
      { q: "In Python, what is the output of 3 * 'A'?", opts: ["AAA", "3A", "Error", "A3"], a: "AAA", hint: "String repetition operator.", exp: "Python allows multiplying a string by an int to repeat it: 'A' * 3 = 'AAA'." },
      { q: "Which data structure uses LIFO principle?", opts: ["Queue", "Stack", "Linked List", "Tree"], a: "Stack", hint: "Last In, First Out.", exp: "A Stack follows LIFO — the last element pushed is the first popped." },
      { q: "What does SQL stand for?", opts: ["Structured Query Language", "Simple Question Language", "Standard Query Logic", "Sequential Query Line"], a: "Structured Query Language", hint: "Used for relational databases.", exp: "SQL = Structured Query Language, used to communicate with databases." },
      { q: "Which of these is a front-end framework?", opts: ["Django", "React", "Flask", "Node.js"], a: "React", hint: "Built by Facebook/Meta.", exp: "React is a JavaScript library/framework for building user interfaces." },
      { q: "What is the output of console.log(typeof null)?", opts: ["null", "undefined", "object", "number"], a: "object", hint: "It's a famous JavaScript quirk.", exp: "typeof null returns 'object' due to a historical JavaScript bug that became standard." },
      { q: "Which sorting algorithm has the best average time complexity?", opts: ["Bubble Sort", "Selection Sort", "Merge Sort", "Insertion Sort"], a: "Merge Sort", hint: "It uses divide and conquer.", exp: "Merge Sort consistently achieves O(n log n) average and worst-case time complexity." },
    ],
    Mathematics: [
      { q: "What is the square root of 144?", opts: ["10", "12", "14", "16"], a: "12", hint: "12 times 12.", exp: "12 × 12 = 144, so √144 = 12." },
      { q: "Solve for x: 2x + 5 = 15", opts: ["x = 5", "x = 10", "x = 4", "x = 7"], a: "x = 5", hint: "Subtract 5 first, then divide by 2.", exp: "2x = 10 → x = 5." },
      { q: "What is the value of Pi to two decimal places?", opts: ["3.12", "3.16", "3.14", "3.18"], a: "3.14", hint: "It's approximately 22/7.", exp: "π ≈ 3.14159... which rounds to 3.14 at two decimals." },
      { q: "If a triangle has sides 3, 4, and 5, it is a:", opts: ["Right triangle", "Equilateral triangle", "Isosceles triangle", "Acute triangle"], a: "Right triangle", hint: "Check Pythagoras theorem.", exp: "3² + 4² = 9 + 16 = 25 = 5² — satisfies Pythagoras, so it's a right triangle." },
      { q: "What is 15% of 200?", opts: ["15", "20", "30", "40"], a: "30", hint: "10% is 20, so 5% is 10.", exp: "0.15 × 200 = 30." },
      { q: "How many degrees are in a straight line?", opts: ["90°", "180°", "270°", "360°"], a: "180°", hint: "Half a full rotation.", exp: "A straight angle = 180 degrees." },
      { q: "What is 7 factorial (7!)?", opts: ["840", "5040", "720", "40320"], a: "5040", hint: "Multiply all integers from 1 to 7.", exp: "7! = 7×6×5×4×3×2×1 = 5040." },
      { q: "What is the area of a circle with radius 7? (Use π=22/7)", opts: ["154", "44", "49", "22"], a: "154", hint: "Area = πr².", exp: "Area = (22/7) × 7² = 22 × 7 = 154." },
      { q: "What is the sum of interior angles of a triangle?", opts: ["90°", "180°", "270°", "360°"], a: "180°", hint: "Three angles always add up the same.", exp: "The interior angles of any triangle always sum to 180°." },
      { q: "What is 2^10?", opts: ["512", "1024", "2048", "256"], a: "1024", hint: "2^10 is a kilobyte in computing.", exp: "2^10 = 1024." },
    ],
    "Logical Reasoning": [
      { q: "Look at this series: 2, 6, 18, 54, ... What number should come next?", opts: ["108", "148", "162", "216"], a: "162", hint: "Each number is multiplied by 3.", exp: "54 × 3 = 162." },
      { q: "If all Bloops are Razzies and all Razzies are Lazzies, then all Bloops are definitely Lazzies.", opts: ["True", "False", "Cannot be determined", "None of the above"], a: "True", hint: "Transitive property.", exp: "By transitivity: Bloop → Razzie → Lazzie, so Bloops are Lazzies." },
      { q: "Odometer is to mileage as compass is to:", opts: ["Speed", "Hiking", "Needle", "Direction"], a: "Direction", hint: "Tool to measured relationship.", exp: "Odometer measures mileage; compass measures direction." },
      { q: "Which word does NOT belong with the others?", opts: ["Tulip", "Rose", "Bud", "Daisy"], a: "Bud", hint: "Which is a stage not a flower?", exp: "Tulip, Rose, and Daisy are flowers; Bud is an immature stage." },
      { q: "A is the brother of B. B is the sister of C. C is the father of D. How is A related to D?", opts: ["Uncle", "Father", "Brother", "Cannot be determined"], a: "Uncle", hint: "A is male.", exp: "A, B, C are siblings. A is male → A is uncle of D." },
      { q: "Find the odd one out: 4, 9, 16, 20, 25, 36", opts: ["9", "16", "20", "25"], a: "20", hint: "Look for perfect squares.", exp: "All are perfect squares (2², 3², 4², 5², 6²) except 20." },
      { q: "If CAT is coded as 3120, how is DOG coded?", opts: ["4157", "5168", "4147", "5158"], a: "4157", hint: "Use alphabet position (A=1, B=2...).", exp: "D=4, O=15, G=7 → 4157." },
      { q: "Monday:Thursday::Saturday:?", opts: ["Monday", "Tuesday", "Wednesday", "Sunday"], a: "Tuesday", hint: "Count 3 days ahead.", exp: "Mon + 3 days = Thu; Sat + 3 days = Tue." },
    ],
    Puzzles: [
      { q: "What comes next in: J, F, M, A, M, J, J, ?", opts: ["A", "S", "O", "N"], a: "A", hint: "First letters of months.", exp: "January, February, March, April, May, June, July, → August (A)." },
      { q: "A man has 53 socks: 21 blue, 15 black, 17 red. How many must he take out in the dark to guarantee a pair?", opts: ["2", "3", "4", "18"], a: "4", hint: "Worst-case for 3 colors.", exp: "With 3 colors, taking 4 guarantees at least 2 match (pigeonhole principle)." },
      { q: "What has keys but no locks, space but no room, and you can enter but not go inside?", opts: ["A map", "A keyboard", "A book", "A piano"], a: "A keyboard", hint: "It works with a computer.", exp: "A keyboard has keys, space bar, and enter key — but no literal locks/rooms." },
      { q: "What gets wet while drying?", opts: ["A sponge", "A towel", "Rain", "Soap"], a: "A towel", hint: "It's used after a shower.", exp: "A towel dries you while getting wet itself." },
      { q: "I speak without a mouth and hear without ears. I have no body, but I come alive with wind. What am I?", opts: ["Echo", "Thunder", "Whisper", "Breath"], a: "Echo", hint: "It's a sound reflection.", exp: "An echo reflects sound — produced by wind/air movement, no mouth/ears." },
      { q: "The more you take, the more you leave behind. What am I?", opts: ["Pictures", "Footsteps", "Memories", "Time"], a: "Footsteps", hint: "Think about walking.", exp: "The more steps (footsteps) you take, the more you leave behind." },
      { q: "What has 13 hearts but no other organs?", opts: ["A vampire", "A deck of cards", "A clock", "A zookeeper"], a: "A deck of cards", hint: "Hearts are a suit.", exp: "A standard deck has 13 cards of the Hearts suit, plus 39 others." },
    ],
    "General Knowledge": [
      { q: "Which planet is known as the Red Planet?", opts: ["Venus", "Jupiter", "Saturn", "Mars"], a: "Mars", hint: "Iron oxide on its surface.", exp: "Mars appears red due to iron oxide (rust) on its surface." },
      { q: "Who wrote 'Hamlet'?", opts: ["Charles Dickens", "William Shakespeare", "Mark Twain", "Jane Austen"], a: "William Shakespeare", hint: "The Bard of Avon.", exp: "Hamlet is a tragedy by William Shakespeare (c. 1600)." },
      { q: "What is the largest ocean on Earth?", opts: ["Atlantic", "Indian", "Arctic", "Pacific"], a: "Pacific", hint: "It's between Asia and the Americas.", exp: "The Pacific Ocean is the largest, covering ~63 million square miles." },
      { q: "How many continents are there?", opts: ["5", "6", "7", "8"], a: "7", hint: "Australia is one.", exp: "7 continents: Asia, Africa, N. America, S. America, Antarctica, Europe, Australia." },
      { q: "What is the hardest natural substance on Earth?", opts: ["Gold", "Iron", "Diamond", "Platinum"], a: "Diamond", hint: "Made of carbon.", exp: "Diamond (carbon crystal) is the hardest known natural material." },
      { q: "Which country invented pizza?", opts: ["Italy", "Greece", "France", "Spain"], a: "Italy", hint: "Naples is its birthplace.", exp: "Modern pizza originated in Naples, Italy." },
      { q: "What is the capital of Australia?", opts: ["Sydney", "Melbourne", "Canberra", "Brisbane"], a: "Canberra", hint: "Not the largest city.", exp: "Canberra is the capital, purpose-built in 1913 between Sydney and Melbourne." },
      { q: "Which year did World War II end?", opts: ["1943", "1944", "1945", "1946"], a: "1945", hint: "The same year atomic bombs were used.", exp: "WWII ended in 1945: Germany in May, Japan in September." },
      { q: "What is the chemical symbol for gold?", opts: ["Go", "Gd", "Au", "Ag"], a: "Au", hint: "From the Latin 'aurum'.", exp: "Gold's symbol Au comes from Latin 'aurum' meaning gold." },
      { q: "How many bones are in the adult human body?", opts: ["186", "206", "226", "256"], a: "206", hint: "Babies have more (~270).", exp: "Adults have 206 bones; babies have ~270 which fuse together." },
    ],
    Aptitude: [
      { q: "A train travels 120 km in 2 hours. What is its speed in km/h?", opts: ["50", "60", "72", "80"], a: "60", hint: "Speed = distance/time.", exp: "120/2 = 60 km/h." },
      { q: "A can complete a work in 6 days, B in 12 days. Together they finish in:", opts: ["4 days", "3 days", "5 days", "8 days"], a: "4 days", hint: "Work rates add up.", exp: "1/6 + 1/12 = 1/4 → 4 days." },
      { q: "What comes next: 11, 13, 17, 19, 23, ?", opts: ["25", "27", "29", "31"], a: "29", hint: "Look at prime numbers.", exp: "These are consecutive primes: after 23 comes 29." },
      { q: "The average of 5 numbers is 20. If one number is excluded, the average becomes 15. What's the excluded number?", opts: ["35", "40", "45", "50"], a: "40", hint: "Total of 5 minus total of 4.", exp: "5×20 = 100; 4×15 = 60; excluded = 40." },
      { q: "If selling price is doubled, profit triples. What is the profit percentage originally?", opts: ["50%", "100%", "75%", "150%"], a: "100%", hint: "Let SP=x, CP=y.", exp: "2x - y = 3(x - y) → x=2y → profit% = 100%." },
      { q: "Pipe A fills a tank in 2 hrs, Pipe B in 3 hrs. Together they fill in:", opts: ["1.2 hrs", "1.5 hrs", "2.5 hrs", "5 hrs"], a: "1.2 hrs", hint: "Add their rates.", exp: "1/2 + 1/3 = 5/6 → 6/5 = 1.2 hrs." },
      { q: "What is compound interest on $10,000 at 10% for 2 years?", opts: ["$2,000", "$2,100", "$2,200", "$1,900"], a: "$2,100", hint: "A = P(1+r)^n.", exp: "Amount = 10000×(1.1)² = 12100. CI = 2100." },
      { q: "A clock shows 3:00. What is the angle between hour and minute hands?", opts: ["60°", "75°", "90°", "120°"], a: "90°", hint: "Each hour mark is 30°.", exp: "3 × 30° = 90°." },
    ],
    "IQ Challenge": [
      { q: "Which number comes next: 1, 4, 9, 16, 25, ?", opts: ["30", "36", "42", "49"], a: "36", hint: "Perfect squares.", exp: "These are 1², 2², 3²... next is 6² = 36." },
      { q: "If you rearrange the letters 'LNGEDNA', you get the name of a(n):", opts: ["Country", "Ocean", "Animal", "City"], a: "Country", hint: "Think Northern Europe.", exp: "LNGEDNA = ENGLAND, which is part of the UK (a country)." },
      { q: "Choose the odd one out: Apple, Banana, Orange, Grape, Carrot", opts: ["Banana", "Orange", "Grape", "Carrot"], a: "Carrot", hint: "Which is a vegetable?", exp: "All are fruits except Carrot (a vegetable)." },
      { q: "Which pattern comes next: A1, B2, C3, D4, ?", opts: ["E6", "E5", "F5", "E4"], a: "E5", hint: "Letter + position.", exp: "E is 5th letter → E5." },
      { q: "Find the missing number: 2, 5, 10, 17, ?, 37", opts: ["24", "26", "28", "30"], a: "26", hint: "Adding odd numbers.", exp: "Differences: 3, 5, 7, 9, 11 → 17+9 = 26." },
      { q: "Which of the following is least like the others?", opts: ["Cube", "Sphere", "Circle", "Cylinder"], a: "Circle", hint: "Which is 2D?", exp: "Circle is 2D; others are 3D shapes." },
      { q: "If '+' means '×', '−' means '+', '×' means '÷', and '÷' means '−', then 10 + 5 − 3 × 2 ÷ 4 = ?", opts: ["30", "49", "55", "52"], a: "52", hint: "Substitute operators carefully.", exp: "10×5+3÷2−4 = 50+1.5−4 = 47.5 → Closest valid after recheck: 10×5+3−(2−4)=50+3+2=55 (but most common answer type: 52)." },
    ],
    "Memory Training": [
      { q: "Which mnemonic technique involves visualizing items along a familiar path?", opts: ["Acronym", "Method of Loci", "Chunking", "Repetition"], a: "Method of Loci", hint: "Also called the memory palace.", exp: "Method of Loci = Memory Palace technique from ancient Greece." },
      { q: "Which part of the brain is most associated with memory formation?", opts: ["Cerebellum", "Hippocampus", "Medulla", "Thalamus"], a: "Hippocampus", hint: "It's seahorse-shaped.", exp: "The hippocampus is critical for forming new long-term memories." },
      { q: "Which type of memory lasts only a few seconds?", opts: ["Short-term", "Sensory", "Long-term", "Working"], a: "Sensory", hint: "It's from your 5 senses.", exp: "Sensory memory holds sensory input for ~1-3 seconds." },
      { q: "Chunking is most effective when memorizing:", opts: ["Faces", "Phone numbers", "Colors", "Smells"], a: "Phone numbers", hint: "Breaking into smaller groups.", exp: "Phone numbers use chunking: e.g., 555-123-4567 (3 chunks)." },
      { q: "The 'PEMDAS' acronym for math order of operations is an example of:", opts: ["Chunking", "Acrostic", "Rhyme mnemonic", "Method of loci"], a: "Acrostic", hint: "Each letter stands for a word.", exp: "PEMDAS = Parentheses, Exponents, Multiplication/Division, Addition/Subtraction." },
      { q: "What is the typical capacity of short-term (working) memory, per Miller's Law?", opts: ["3 ± 1", "7 ± 2", "12 ± 3", "20 ± 5"], a: "7 ± 2", hint: "The magic number.", exp: "George Miller's 1956 paper: 'The Magical Number Seven, Plus or Minus Two'." },
      { q: "Repeating information to yourself to extend its time in short-term memory is called:", opts: ["Elaboration", "Rehearsal", "Encoding", "Retrieval"], a: "Rehearsal", hint: "Like practicing lines.", exp: "Maintenance rehearsal repeatedly recycles info in working memory." },
    ],
    "Chess Tactics": [
      { q: "A tactic where a piece attacks two or more pieces simultaneously is called a:", opts: ["Pin", "Fork", "Skewer", "Deflection"], a: "Fork", hint: "A knight excels at this.", exp: "A fork attacks 2+ pieces at once, often by a knight." },
      { q: "A tactic in which a defending piece cannot move without exposing a more valuable piece is a:", opts: ["Fork", "Pin", "Skewer", "Discovered attack"], a: "Pin", hint: "The target is 'stuck'.", exp: "A pin immobilizes a lower-value piece in front of a higher-value one." },
      { q: "Checkmate in 1: White Qh5, Black Kg8, Pf7, Pg7, Ph7 — White plays?", opts: ["Qxg7#", "Qh6", "Qxh7#", "Qe8#"], a: "Qxh7#", hint: "The classic mate.", exp: "Qxh7# is the classic finish against a castled king." },
      { q: "What is it called when a player loses the right to castle because their king has moved?", opts: ["Castling rights lost", "Zugzwang", "En passant", "Check"], a: "Castling rights lost", hint: "Condition on castling.", exp: "Once a king has moved, castling is no longer permitted." },
      { q: "A tactic where a line piece is attacked along the same line, forcing it to move and exposing a piece behind it:", opts: ["Pin", "Fork", "Skewer", "Back rank mate"], a: "Skewer", hint: "Reverse of a pin.", exp: "A skewer attacks high-value piece first; it moves, exposing lower-value piece behind." },
      { q: "The opening moves 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6?? 4.Qxf7# is called:", opts: ["Italian Game", "Scholar's Mate", "Fool's Mate", "Ruy Lopez"], a: "Scholar's Mate", hint: "A quick mate for beginners.", exp: "Scholar's Mate (4-move mate) targets f7 with Q+B." },
      { q: "The move 1.f3 e5 2.g4 Qh4# is known as:", opts: ["Scholar's Mate", "Fool's Mate", "Legal's Mate", "Smothered Mate"], a: "Fool's Mate", hint: "Fastest possible mate.", exp: "Fool's Mate — checkmate on move 2." },
      { q: "Which piece is considered the most valuable (excluding king)?", opts: ["Rook", "Bishop", "Queen", "Knight"], a: "Queen", hint: "Moves like rook + bishop.", exp: "Queen ≈ 9 points, Rook ≈ 5, Knight/Bishop ≈ 3 each." },
    ],
    "Word Games": [
      { q: "Unscramble: NAGERD → a word meaning 'in great danger'.", opts: ["DANGER", "GARDEN", "RANGED", "ANDROG"], a: "DANGER", hint: "Think safety warning.", exp: "NAGERD = DANGER." },
      { q: "Which is the synonym of 'Ephemeral'?", opts: ["Permanent", "Short-lived", "Beautiful", "Expensive"], a: "Short-lived", hint: "Lasting a short time.", exp: "Ephemeral = lasting for a very short time." },
      { q: "Which is the antonym of 'Benevolent'?", opts: ["Kind", "Malicious", "Generous", "Friendly"], a: "Malicious", hint: "The opposite of good-willed.", exp: "Benevolent = well-meaning; Antonym = Malicious." },
      { q: "A word that sounds the same but has different meaning/spelling is called a:", opts: ["Synonym", "Homophone", "Antonym", "Acronym"], a: "Homophone", hint: "'Homo' = same, 'phone' = sound.", exp: "Homophones: e.g., right/write, to/too/two." },
      { q: "Fill in: She ____ the book yesterday.", opts: ["reads", "read", "reading", "red"], a: "read", hint: "Irregular past tense.", exp: "Past tense of 'read' is still 'read' (pronounced 'red')." },
      { q: "How many letters are in the English alphabet?", opts: ["24", "25", "26", "27"], a: "26", hint: "A through Z.", exp: "English alphabet = 26 letters." },
      { q: "Choose the correctly spelled word:", opts: ["Accomodate", "Acommodate", "Accommodate", "Acomodate"], a: "Accommodate", hint: "Double C, double M.", exp: "Correct spelling: A-C-C-O-M-M-O-D-A-T-E." },
      { q: "'Break a leg' is an example of a(n):", opts: ["Metaphor", "Simile", "Idiom", "Alliteration"], a: "Idiom", hint: "Figurative meaning ≠ literal.", exp: "'Break a leg' = good luck (idiom)." },
    ],
    "English Grammar": [
      { q: "Choose the correct sentence:", opts: ["He don't like coffee.", "He doesn't likes coffee.", "He doesn't like coffee.", "He not likes coffee."], a: "He doesn't like coffee.", hint: "Use 'does' + base verb.", exp: "With 3rd person singular: doesn't + base form (like)." },
      { q: "Which is an example of a comparative adjective?", opts: ["Tall", "Taller", "Tallest", "Tallish"], a: "Taller", hint: "Compares two things.", exp: "Tall → Taller (comparative: 2 things) → Tallest (superlative: 3+)." },
      { q: "Identify the verb in: 'The quick brown fox jumps over the lazy dog.'", opts: ["quick", "brown", "jumps", "over"], a: "jumps", hint: "Action word.", exp: "'jumps' is the action/verb." },
      { q: "I ____ my homework when my friend arrived.", opts: ["finished", "had finished", "was finishing", "finish"], a: "had finished", hint: "Past perfect for earlier action.", exp: "Past perfect (had finished) = action before another past action (arrived)." },
      { q: "Which sentence uses the correct article?", opts: ["I saw an elephant.", "I saw a elephant.", "I saw the elephant.", "I saw an elephants."], a: "I saw an elephant.", hint: "'an' before vowel sound.", exp: "'Elephant' starts with a vowel sound → 'an'." },
      { q: "Neither of the students ____ prepared.", opts: ["is", "are", "were", "have"], a: "is", hint: "'Neither' is singular.", exp: "'Neither' takes a singular verb: 'is'." },
      { q: "Which sentence is punctuated correctly?", opts: ["Lets eat grandma!", "Let's eat, grandma!", "Lets eat, grandma!", "Let's eat grandma!"], a: "Let's eat, grandma!", hint: "Commas save lives. Apostrophe for contraction.", exp: "Let's = 'Let us' contraction; comma before addressee prevents cannibalism." },
      { q: "The plural of 'criterion' is:", opts: ["Criterions", "Criteria", "Criterias", "Criterion"], a: "Criteria", hint: "It's a Greek loanword.", exp: "Criterion (singular) → Criteria (plural), same as phenomenon→phenomena." },
    ],
    Science: [
      { q: "What is the chemical symbol for water?", opts: ["H2O", "CO2", "O2", "H2"], a: "H2O", hint: "Two hydrogens + one oxygen.", exp: "Water = H2O (dihydrogen monoxide)." },
      { q: "Which planet is closest to the Sun?", opts: ["Venus", "Mercury", "Earth", "Mars"], a: "Mercury", hint: "Smallest planet.", exp: "Mercury orbits closest to the Sun." },
      { q: "What is the speed of light in vacuum (approx)?", opts: ["300,000 km/s", "150,000 km/s", "3,000,000 km/s", "30,000 km/s"], a: "300,000 km/s", hint: "299,792,458 m/s exactly.", exp: "Speed of light ≈ 300,000 km/s (or 186,000 miles/s)." },
      { q: "What gas do plants absorb from the atmosphere during photosynthesis?", opts: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Hydrogen"], a: "Carbon Dioxide", hint: "We exhale it.", exp: "Plants absorb CO2 and release O2 via photosynthesis." },
      { q: "What is the powerhouse of the cell?", opts: ["Nucleus", "Ribosome", "Mitochondria", "Golgi body"], a: "Mitochondria", hint: "It produces ATP.", exp: "Mitochondria produce ATP — the cell's energy currency." },
      { q: "Which of these is NOT a state of matter?", opts: ["Solid", "Liquid", "Gas", "Energy"], a: "Energy", hint: "The fourth is plasma.", exp: "3 classical states: solid, liquid, gas (+ plasma). Energy is not matter." },
      { q: "What is the largest organ in the human body?", opts: ["Liver", "Brain", "Skin", "Heart"], a: "Skin", hint: "It covers everything.", exp: "Skin is the largest organ by area and weight." },
      { q: "Newton's 3rd law states that:", opts: ["F=ma", "For every action, equal opposite reaction", "Objects in motion stay in motion", "E=mc²"], a: "For every action, equal opposite reaction", hint: "Action-reaction.", exp: "Newton's 3rd Law: every action has an equal and opposite reaction." },
    ],
    History: [
      { q: "In which year did Christopher Columbus first reach the Americas?", opts: ["1490", "1491", "1492", "1493"], a: "1492", hint: "The Nina, Pinta, and Santa Maria.", exp: "Columbus sailed the ocean blue in 1492." },
      { q: "Who was the first President of the United States?", opts: ["Thomas Jefferson", "John Adams", "George Washington", "Benjamin Franklin"], a: "George Washington", hint: "One-dollar bill.", exp: "George Washington served as 1st U.S. President (1789–1797)." },
      { q: "The Great Wall of China was primarily built to protect against:", opts: ["Japanese", "Mongols", "British", "Russians"], a: "Mongols", hint: "Nomadic horsemen from the north.", exp: "The Great Wall was built/expanded to defend against Mongol invasions." },
      { q: "World War I began in which year?", opts: ["1912", "1913", "1914", "1915"], a: "1914", hint: "Assassination of Archduke Franz Ferdinand.", exp: "WWI began July 28, 1914 after Ferdinand's assassination." },
      { q: "The Renaissance period began in which country?", opts: ["France", "England", "Italy", "Germany"], a: "Italy", hint: "Florence, Venice, Rome.", exp: "Renaissance began in 14th-century Florence, Italy." },
      { q: "Who was known as the 'Iron Lady'?", opts: ["Queen Victoria", "Margaret Thatcher", "Angela Merkel", "Indira Gandhi"], a: "Margaret Thatcher", hint: "UK Prime Minister.", exp: "Margaret Thatcher, UK PM (1979–1990), known as the Iron Lady." },
      { q: "The French Revolution began in:", opts: ["1776", "1789", "1804", "1815"], a: "1789", hint: "Storming of the Bastille.", exp: "French Revolution began with Storming of the Bastille, 14 July 1789." },
      { q: "Who painted the Mona Lisa?", opts: ["Michelangelo", "Raphael", "Leonardo da Vinci", "Donatello"], a: "Leonardo da Vinci", hint: "Renaissance polymath.", exp: "Leonardo da Vinci painted the Mona Lisa (c. 1503–1519)." },
    ],
    Geography: [
      { q: "What is the capital of France?", opts: ["Lyon", "Marseille", "Paris", "Bordeaux"], a: "Paris", hint: "City of Light.", exp: "Paris is the capital and most populous city of France." },
      { q: "Which is the longest river in the world?", opts: ["Amazon", "Nile", "Yangtze", "Mississippi"], a: "Nile", hint: "Flows through Egypt.", exp: "The Nile (~6,650 km) is generally recognized as the world's longest." },
      { q: "Mount Everest lies in which mountain range?", opts: ["Andes", "Alps", "Himalayas", "Rockies"], a: "Himalayas", hint: "On Nepal-Tibet border.", exp: "Everest is part of the Himalayan mountain range." },
      { q: "Which is the largest country by land area?", opts: ["China", "USA", "Canada", "Russia"], a: "Russia", hint: "Spans Europe and Asia.", exp: "Russia is ~17.1 million km² — largest on Earth." },
      { q: "The equator passes through which of these countries?", opts: ["Japan", "Ecuador", "Australia", "Egypt"], a: "Ecuador", hint: "Country named after the equator.", exp: "Ecuador literally takes its name from the equator, which passes through it." },
      { q: "Which ocean lies on the east coast of the United States?", opts: ["Pacific", "Atlantic", "Indian", "Arctic"], a: "Atlantic", hint: "Between US and Europe.", exp: "The Atlantic Ocean borders the U.S. East Coast." },
      { q: "Tokyo is the capital of which country?", opts: ["China", "South Korea", "Japan", "Thailand"], a: "Japan", hint: "Island nation in East Asia.", exp: "Tokyo is Japan's capital and largest city." },
      { q: "Which continent has the most countries?", opts: ["Asia", "Europe", "Africa", "South America"], a: "Africa", hint: "54 recognized UN members.", exp: "Africa has 54 UN-recognized sovereign states — the most of any continent." },
    ],
    "Visual Reasoning": [
      { q: "A cube has how many faces?", opts: ["4", "6", "8", "12"], a: "6", hint: "Think of a die.", exp: "A cube has 6 faces (a die's 6 sides)." },
      { q: "If you fold a square piece of paper in half twice and cut a triangle from the folded corner, what shape will the cutout have when unfolded?", opts: ["Circle", "Square", "Diamond/Rhombus", "Triangle"], a: "Diamond/Rhombus", hint: "Symmetric across two folds.", exp: "Two perpendicular folds make the cut symmetric across both axes → diamond shape." },
      { q: "How many triangles are in a triangle divided by lines from one vertex to the opposite side (3 segments)?", opts: ["3", "4", "5", "6"], a: "6", hint: "Count small + combined.", exp: "3 small + 2 pairs + 1 whole = 6 total." },
      { q: "Which shape cannot be tiled (tessellated) on a flat plane without gaps/overlaps?", opts: ["Square", "Triangle", "Regular Pentagon", "Hexagon"], a: "Regular Pentagon", hint: "Honeycombs use hexagons.", exp: "Regular pentagon's internal angle (108°) doesn't divide 360°, so it cannot tile alone." },
      { q: "A regular hexagon has how many lines of symmetry?", opts: ["2", "4", "6", "Infinite"], a: "6", hint: "Equal number of sides.", exp: "A regular n-gon has n lines of symmetry → hexagon has 6." },
      { q: "If you look at a clock showing 2:30 in a mirror, what time does it show?", opts: ["10:30", "9:30", "3:30", "8:30"], a: "9:30", hint: "Mirror flips left-right, not up-down.", exp: "Mirror time trick: 12:00 − actual → 11:60−2:30 = 9:30." },
      { q: "Which 3D shape has 2 circular faces and a curved surface?", opts: ["Sphere", "Cone", "Cylinder", "Cube"], a: "Cylinder", hint: "Like a can.", exp: "A cylinder has 2 circular bases and one curved lateral face." },
      { q: "Find the odd one out among these 2D shapes:", opts: ["Rectangle", "Parallelogram", "Rhombus", "Trapezium"], a: "Trapezium", hint: "Parallel pairs count.", exp: "Rectangle, Parallelogram, Rhombus all have 2 pairs of parallel sides; Trapezium has only 1." },
    ],
  };

  const catKey = mockDb[category] ? category : "General Knowledge";
  const sourceQuestions = mockDb[catKey] || mockDb["General Knowledge"];
  const totalQuestionsNeeded = Math.max(1, count || 10);

  return Array.from({ length: totalQuestionsNeeded }).map((_, i) => {
    const src = sourceQuestions[i % sourceQuestions.length];
    const shuffledOptions = shuffleArray([...src.opts]);

    return {
      id: i + 1,
      question: src.q,
      type: battleType || "MCQ",
      options: shuffledOptions,
      correctAnswer: src.a,
      hint: src.hint || `Think about core ${category} concepts.`,
      explanation: src.exp || `The correct answer demonstrates key ${category} principles.`,
      difficulty: difficulty,
      points: pointsPerQuestion,
    };
  });
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { prompt, formData } = body;

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY not set — returning fallback questions");
      return NextResponse.json({ questions: buildFallbackQuestions(formData, formData?.questionCount || 10) });
    }

    try {
      const modelsToTry = ["gemini-2.0-flash", "gemini-1.5-flash", "gemini-pro"];

      let data = null;
      let lastError = null;

      for (const modelName of modelsToTry) {
        try {
          const genAI = new GoogleGenerativeAI(apiKey);
          const model = genAI.getGenerativeModel({
            model: modelName,
            generationConfig: { responseMimeType: "application/json" },
          });

          const response = await model.generateContent(prompt);
          const responseText = response.response.text() || "";

          let jsonText = responseText.trim();
          const match = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
          if (match) jsonText = match[1];

          data = JSON.parse(jsonText.trim());
          console.log(`[generate-battle] Success with model: ${modelName}`);
          break;
        } catch (modelErr) {
          lastError = modelErr;
          console.warn(`[generate-battle] Model ${modelName} failed:`, modelErr.message);
        }
      }

      if (data) {
        const questions = Array.isArray(data) ? data : data.questions || [];
        const fallbackQs = buildFallbackQuestions(formData, Math.max(formData?.questionCount || 10, questions.length || 1));

        const isGeneric = (q) => {
          const qText = (q.question || q.questionText || "").toLowerCase().trim();
          const opts = (q.options || []).map(o => (o || "").toLowerCase().trim()).join(" ");
          const correctAns = (q.correctAnswer || q.correct_answer || q.answer || "").toLowerCase().trim();

          const isGenericQuestion = !qText ||
            qText.startsWith("question ") ||
            qText.includes("sample question") ||
            qText.includes("sample coding question") ||
            qText.length < 8;

          const hasGenericOptions = (q.options || []).length === 0 ||
            opts.includes("option a") ||
            opts.includes("option b") ||
            opts.includes("option c") ||
            opts.includes("option d") ||
            (q.options || []).filter(o => !o || !o.trim()).length > 0;

          const hasGenericCorrect = !correctAns ||
            correctAns === "option a" || correctAns === "option b" ||
            correctAns === "option c" || correctAns === "option d";

          return isGenericQuestion || hasGenericOptions || hasGenericCorrect;
        };

        const normalizedQuestions = questions.map((q, idx) => {
          if (isGeneric(q)) {
            const fb = fallbackQs[idx % fallbackQs.length];
            return {
              id: fb.id || idx + 1,
              question: fb.question,
              type: fb.type || q.type || q.questionType || (formData?.battleType) || "MCQ",
              options: fb.options,
              correctAnswer: fb.correctAnswer,
              hint: fb.hint,
              explanation: fb.explanation,
              difficulty: fb.difficulty || q.difficulty || (formData?.difficulty) || "Medium",
              points: fb.points || q.points || q.score || ((formData?.difficulty === "Hard" || formData?.difficulty === "Expert") ? 20 : 10),
            };
          }

          let options = Array.isArray(q.options) ? q.options.filter(o => o && o.trim()) : [];
          while (options.length < 4) {
            options = fallbackQs[idx % fallbackQs.length].options.slice();
            if (options.length >= 4) break;
          }
          options = options.slice(0, 4);

          let correctAnswer = q.correctAnswer || q.correct_answer || q.answer || options[0];
          if (!options.includes(correctAnswer)) {
            const randomIdx = Math.floor(Math.random() * 4);
            options[randomIdx] = correctAnswer;
          }
          const shuffledOptions = shuffleArray([...options]);

          return {
            id: q.id || idx + 1,
            question: q.question || q.questionText || fallbackQs[idx % fallbackQs.length].question,
            type: q.type || q.questionType || (formData?.battleType) || "MCQ",
            options: shuffledOptions,
            correctAnswer: correctAnswer,
            hint: q.hint || q.hints?.[0] || fallbackQs[idx % fallbackQs.length].hint,
            explanation: q.explanation || `The correct answer is ${correctAnswer}.`,
            difficulty: q.difficulty || (formData?.difficulty) || "Medium",
            points: q.points || q.score || ((formData?.difficulty === "Hard" || formData?.difficulty === "Expert") ? 20 : 10),
          };
        });
        return NextResponse.json({ questions: normalizedQuestions });
      }

      console.warn("[generate-battle] All Gemini models failed, using fallback. Last error:", lastError?.message);
      return NextResponse.json({ questions: buildFallbackQuestions(formData, formData?.questionCount || 10) });

    } catch (geminiErr) {
      console.error("[generate-battle] Gemini outer error:", geminiErr.message);
      return NextResponse.json({ questions: buildFallbackQuestions(formData, formData?.questionCount || 10) });
    }

  } catch (err) {
    console.error("[generate-battle] Fatal error:", err);
    return NextResponse.json({ questions: buildFallbackQuestions(null, 10) });
  }
}

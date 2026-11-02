"use server";

import { auth, currentUser, clerkClient } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { schema } from "@/lib/db";
import { eq, and, asc, desc, sql, count, inArray } from "drizzle-orm";
import { cache } from "react";
import { deductBattleCredits, isSubscriptionActive, checkAndRefillDailyCredits } from "@/services/credit.service";
import { CREDIT_COSTS } from "@/constants";

function getDifficulty(levelNumber) {
  if (levelNumber <= 33) return "easy";
  if (levelNumber <= 66) return "medium";
  if (levelNumber <= 90) return "hard";
  return "insane";
}

function generateQuestionsForLevel(categorySlug, levelNumber) {
  const difficulty = getDifficulty(levelNumber);

  switch (categorySlug) {
    case "coding": {
      const codingEasy = [
        { question: "What is the time complexity of searching in an array?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], correctAnswer: "O(n)", hint: "You check each element one by one.", explanation: "Linear search runs in O(n) time." },
        { question: "Which of the following is a loop in JavaScript?", options: ["if", "for", "switch", "try-catch"], correctAnswer: "for", hint: "It repeats a block of code.", explanation: "for, while, and do-while are JavaScript loops." },
        { question: "What is the value of 2 + 2 in JavaScript?", options: ["3", "4", "5", "6"], correctAnswer: "4", hint: "Basic addition.", explanation: "2 plus 2 equals 4." },
        { question: "Which data type represents true/false values?", options: ["String", "Number", "Boolean", "Object"], correctAnswer: "Boolean", hint: "Think of binary values.", explanation: "Booleans are either true or false." },
        { question: "What is the keyword to declare a variable in ES6?", options: ["var", "let/const", "function", "class"], correctAnswer: "let/const", hint: "Modern variable declarations.", explanation: "let and const are modern variable declaration keywords in ES6." }
      ];
      const codingMedium = [
        { question: "What is the time complexity of merge sort?", options: ["O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"], correctAnswer: "O(n log n)", hint: "Divide and conquer.", explanation: "Merge sort splits the array and merges sorted halves in O(n log n)." },
        { question: "Which data structure uses LIFO principle?", options: ["Queue", "Stack", "Linked List", "Tree"], correctAnswer: "Stack", hint: "Last In First Out.", explanation: "Stacks follow Last In First Out order." },
        { question: "What does DOM stand for?", options: ["Data Object Model", "Document Object Model", "Digital Object Model", "Desktop Object Model"], correctAnswer: "Document Object Model", hint: "It's for web pages.", explanation: "The Document Object Model represents HTML elements as a tree." },
        { question: "What is a promise in JavaScript?", options: ["A callback function", "An object representing an asynchronous operation", "A type of loop", "A DOM element"], correctAnswer: "An object representing an asynchronous operation", hint: "Used for async/await.", explanation: "Promises handle asynchronous operations and their outcomes." },
        { question: "Which is used to handle errors in async code?", options: ["if-else", "try-catch", "switch", "for loop"], correctAnswer: "try-catch", hint: "Use with async/await.", explanation: "try-catch blocks are used to handle errors in JavaScript, including async code." }
      ];
      const codingHard = [
        { question: "What is the space complexity of a recursive factorial function?", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"], correctAnswer: "O(n)", hint: "Call stack.", explanation: "The call stack grows to n in a naive recursive factorial." },
        { question: "Which sorting algorithm is unstable?", options: ["Merge Sort", "Bubble Sort", "Quick Sort", "Insertion Sort"], correctAnswer: "Quick Sort", hint: "It swaps elements without preserving order for equal keys.", explanation: "Quick sort is an unstable sorting algorithm." },
        { question: "What is a closure in JavaScript?", options: ["A function that takes no arguments", "A function that returns another function and remembers its scope", "A loop that closes automatically", "A type of error"], correctAnswer: "A function that returns another function and remembers its scope", hint: "Remembers variables from outer scope.", explanation: "Closures allow functions to access variables from an outer function scope even after the outer function has closed." },
        { question: "What is a hash table used for?", options: ["Sorting data", "Storing key-value pairs efficiently", "Graph traversal", "File storage"], correctAnswer: "Storing key-value pairs efficiently", hint: "O(1) average access.", explanation: "Hash tables store key-value pairs with average O(1) access time." },
        { question: "What is event bubbling?", options: ["Events are dispatched to child elements first", "Events are dispatched to parent elements first", "Events are stopped immediately", "Events are only on click"], correctAnswer: "Events are dispatched to child elements first", hint: "Bubbles up the DOM tree.", explanation: "In event bubbling, an event is handled by the innermost element first, then propagates up to parent elements." }
      ];
      const codingInsane = [
        { question: "What is the time complexity of the Bellman-Ford algorithm?", options: ["O(V)", "O(E)", "O(V*E)", "O(V²)"], correctAnswer: "O(V*E)", hint: "Relaxes all edges V-1 times.", explanation: "Bellman-Ford runs in O(V*E) time." },
        { question: "Which problem is NP-complete?", options: ["Sorting", "Shortest path", "Traveling Salesman Problem (TSP)", "Binary search"], correctAnswer: "Traveling Salesman Problem (TSP)", hint: "It's a famous hard problem.", explanation: "TSP is a well-known NP-complete problem." },
        { question: "What is the purpose of a Red-Black tree?", options: ["To make sorting faster", "To maintain a balanced BST", "To store strings only", "To reduce space complexity to O(1)"], correctAnswer: "To maintain a balanced BST", hint: "Self-balancing.", explanation: "Red-Black trees are self-balancing binary search trees ensuring O(log n) operations." },
        { question: "What is a higher-order function?", options: ["A function that takes or returns a function", "A function with a high time complexity", "A function that only uses arithmetic", "A function with many parameters"], correctAnswer: "A function that takes or returns a function", hint: "Used in functional programming.", explanation: "Higher-order functions are functions that take functions as arguments or return functions." },
        { question: "What is React's useState hook used for?", options: ["Fetching data", "Managing component state", "Routing", "Styling components"], correctAnswer: "Managing component state", hint: "State management.", explanation: "useState is a React hook for managing local state in functional components." }
      ];

      const pool = difficulty === "easy" ? codingEasy : difficulty === "medium" ? codingMedium : difficulty === "hard" ? codingHard : codingInsane;
      const startIndex = (levelNumber - 1) * 3;
      const questions = [];
      for (let i = 0; i < 3; i++) {
        questions.push(pool[(startIndex + i) % pool.length]);
      }
      return questions;
    }

    case "mathematics": {
      const mathEasy = [
        { question: `What is ${levelNumber} + 5?`, options: [`${levelNumber + 5}`, `${levelNumber - 5}`, `${levelNumber * 5}`, `${levelNumber / 5}`], correctAnswer: `${levelNumber + 5}`, hint: "Simple addition.", explanation: `${levelNumber} plus 5 equals ${levelNumber +5}.` },
        { question: `What is ${levelNumber} * 3?`, options: [`${levelNumber * 3}`, `${levelNumber +3}`, `${levelNumber -3}`, `${levelNumber /3}`], correctAnswer: `${levelNumber *3}`, hint: "Multiply by 3.", explanation: `${levelNumber} multiplied by3 equals ${levelNumber *3}.` },
        { question: "What is the area of a square with side length 5?", options: ["10", "15", "20", "25"], correctAnswer: "25", hint: "Area = side².", explanation: "Area is 5² = 25." },
        { question: "What is 100 - 37?", options: ["63", "73", "53", "83"], correctAnswer: "63", hint: "Subtract 30 then 7.", explanation: "100 minus 37 is 63." },
        { question: "What is 4 squared?", options: ["8", "16", "20", "12"], correctAnswer: "16", hint: "4 *4.", explanation: "4 squared is 4*4=16." }
      ];
      const mathMedium = [
        { question: "Solve for x: 3x + 5 = 20", options: ["3", "4", "5", "6"], correctAnswer: "5", hint: "Subtract 5 first.", explanation: "3x=15 →x=5." },
        { question: "What is the perimeter of a rectangle with length 7 and width 3?", options: ["10", "20", "21", "42"], correctAnswer: "20", hint: "2*(length+width).", explanation: "2*(7+3)=20." },
        { question: "What is 30% of 200?", options: ["40", "50", "60", "70"], correctAnswer: "60", hint: "0.3 × 200.", explanation: "30% of 200 is 60." },
        { question: "What is the square root of 81?", options: ["7", "8", "9", "10"], correctAnswer: "9", hint: "9 ×9.", explanation: "The square root of 81 is9." },
        { question: "What is the average of 2, 4, 6, and 8?", options: ["4", "5", "6", "7"], correctAnswer: "5", hint: "Sum divided by count.", explanation: "(2+4+6+8)/4=20/4=5." }
      ];
      const mathHard = [
        { question: "What is the derivative of 3x² + 2x?", options: ["3x+2", "6x+2", "6x", "3x"], correctAnswer: "6x+2", hint: "Power rule.", explanation: "The derivative is 6x+2." },
        { question: "What is sin(0)?", options: ["0", "1", "-1", "0.5"], correctAnswer: "0", hint: "Unit circle.", explanation: "The sine of 0 degrees is 0." },
        { question: "What is log base 2 of 8?", options: ["2", "3", "4", "5"], correctAnswer: "3", hint: "2^3=8.", explanation: "Log base 2 of 8 is 3." },
        { question: "What is the value of π approximately?", options: ["2.14", "3.14", "4.14", "5.14"], correctAnswer: "3.14", hint: "Pi is ~3.14159.", explanation: "Pi is approximately 3.14." },
        { question: "What is the hypotenuse of a right triangle with legs 3 and4?", options: ["5", "6", "7", "8"], correctAnswer: "5", hint: "Pythagorean theorem.", explanation: "3²+4²=5² →25=25." }
      ];
      const mathInsane = [
        { question: "What is the integral of cos(x) dx?", options: ["sin(x) + C", "cos(x)+C", "-sin(x)+C", "-cos(x)+C"], correctAnswer: "sin(x) + C", hint: "Integral of cos is sin.", explanation: "The integral of cos(x) is sin(x) + C." },
        { question: "What is the sum of the first 10 positive integers?", options: ["45", "50", "55", "60"], correctAnswer: "55", hint: "n(n+1)/2.", explanation: "10×11/2 =55." },
        { question: "What is the determinant of a 2x2 identity matrix?", options: ["0", "1", "-1", "2"], correctAnswer: "1", hint: "1×1 -0×0.", explanation: "Identity matrix determinant is 1." },
        { question: "What is the derivative of e^x?", options: ["e^x", "x e^x", "ln x", "1/x"], correctAnswer: "e^x", hint: "Derivative of e^x is itself.", explanation: "The derivative of e^x is e^x." },
        { question: "What is the limit as x approaches 0 of sin(x)/x?", options: ["0", "1", "Infinity", "Undefined"], correctAnswer: "1", hint: "Standard limit.", explanation: "The limit is 1." }
      ];

      const pool = difficulty === "easy" ? mathEasy : difficulty === "medium" ? mathMedium : difficulty === "hard" ? mathHard : mathInsane;
      const startIndex = (levelNumber - 1) * 3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex +i) % pool.length]);
      return questions;
    }

    case "logical-reasoning": {
      const lrEasy = [
        { question: "Complete the sequence: 2,4,6,8,?", options: ["9", "10", "11", "12"], correctAnswer: "10", hint: "Even numbers.", explanation: "Next even number is 10." },
        { question: "All cats are mammals. Fluffy is a cat. What is Fluffy?", options: ["Dog", "Mammal", "Fish", "Bird"], correctAnswer: "Mammal", hint: "Syllogism.", explanation: "All cats are mammals, so Fluffy is a mammal." },
        { question: "Which is the odd one out? Apple, Banana, Carrot, Orange", options: ["Apple", "Banana", "Carrot", "Orange"], correctAnswer: "Carrot", hint: "Vegetable vs fruit.", explanation: "Carrot is a vegetable; others are fruits." },
        { question: "If you have 5 apples and give 2 away, how many are left?", options: ["1", "2", "3", "4"], correctAnswer: "3", hint: "Subtract.", explanation: "5 minus2 is 3." },
        { question: "What comes next: A, C, E, G,?", options: ["H", "I", "J", "K"], correctAnswer: "I", hint: "Skip one letter.", explanation: "Skip one letter each time: A,C,E,G,I." }
      ];
      const lrMedium = [
        { question: "Complete the pattern: 1, 3, 6, 10,?", options: ["12", "13", "14", "15"], correctAnswer: "15", hint: "Triangular numbers.", explanation: "Add 2,3,4,5: next is 10+5=15." },
        { question: "If A > B and B > C, then what is true?", options: ["A > C", "A < C", "A = C", "Cannot determine"], correctAnswer: "A > C", hint: "Transitive property.", explanation: "Transitive: A>B>C so A>C." },
        { question: "Only birds have feathers. A penguin has feathers. What is a penguin?", options: ["Mammal", "Bird", "Reptile", "Fish"], correctAnswer: "Bird", hint: "Only birds have feathers.", explanation: "Penguins are birds." },
        { question: "What is the next number: 100, 90, 80, 70,?", options: ["60", "50", "40", "30"], correctAnswer: "60", hint: "Subtract 10.", explanation: "100-10 each time: 70-10=60." },
        { question: "Which word means the opposite of \"big\"?", options: ["Large", "Small", "Tall", "Wide"], correctAnswer: "Small", hint: "Antonym.", explanation: "Small is opposite of big." }
      ];
      const lrHard = [
        { question: "Complete: 1, 1, 2, 3, 5, 8,?", options: ["10", "11", "12", "13"], correctAnswer: "13", hint: "Fibonacci.", explanation: "Each number is sum of previous two: 5+8=13." },
        { question: "If some dogs are brown and some brown things are toys, what can we conclude?", options: ["Some dogs are toys", "All dogs are toys", "No dogs are toys", "Cannot determine"], correctAnswer: "Cannot determine", hint: "Think of separate groups.", explanation: "Cannot guarantee overlap between dogs and toys." },
        { question: "Mary's mother has three children: April, May, and?", options: ["June", "Mary", "July", "Spring"], correctAnswer: "Mary", hint: "Read first part again.", explanation: "It's Mary's mother, so the third child is Mary." },
        { question: "What is half of a quarter?", options: ["1/2", "1/4", "1/8", "1/16"], correctAnswer: "1/8", hint: "Multiply 1/2 by1/4.", explanation: "1/2 ×1/4 =1/8." },
        { question: "If today is Tuesday, what day will it be in 10 days?", options: ["Wednesday", "Thursday", "Friday", "Saturday"], correctAnswer: "Friday", hint: "10 mod7 is 3.", explanation: "Tuesday +3 =Friday." }
      ];
      const lrInsane = [
        { question: "A says B lies; B says C lies; C says A and B lie. Who is truthful?", options: ["A", "B", "C", "None"], correctAnswer: "B", hint: "Test each possibility.", explanation: "If B truthful, then C lies, so A/B don't both lie; A lies, consistent." },
        { question: "How many times do clock hands overlap in 12 hours?", options: ["10", "11", "12", "13"], correctAnswer: "11", hint: "Not 12.", explanation: "Hands overlap 11 times in 12 hours." },
        { question: "You have 3-gallon and 5-gallon jugs. How to measure exactly 4 gallons?", options: ["Fill 5, pour to 3, refill 3, pour to 5 until full", "Fill 3 twice", "Fill 5, pour half", "Impossible"], correctAnswer: "Fill 5, pour to 3, refill 3, pour to5 until full", hint: "Classic water puzzle.", explanation: "That method gives exactly4 gallons in the5-gallon jug." },
        { question: "What is the next number: 8,27,64,125,?", options: ["200", "216", "250", "300"], correctAnswer: "216", hint: "Cubes.", explanation: "2³,3³,4³,5³,6³=216." },
        { question: "If all roses are flowers and some flowers fade quickly, what about roses?", options: ["All roses fade quickly", "Some roses fade quickly", "No roses fade quickly", "Cannot determine"], correctAnswer: "Cannot determine", hint: "Some flowers may not be roses.", explanation: "Cannot determine about roses specifically." }
      ];

      const pool = difficulty === "easy" ? lrEasy : difficulty === "medium" ? lrMedium : difficulty === "hard" ? lrHard : lrInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "puzzles": {
      const puzzlesEasy = [
        { question: "What has a head and tail but no body?", options: ["A coin", "A snake", "A book", "A car"], correctAnswer: "A coin", hint: "Money.", explanation: "A coin has a head and a tail side." },
        { question: "What belongs to you but is used more by others?", options: ["Your phone", "Your name", "Your food", "Your bed"], correctAnswer: "Your name", hint: "People call you by it.", explanation: "Your name is used more by others." },
        { question: "What gets wetter as it dries?", options: ["A sponge", "A towel", "A shirt", "A glass"], correctAnswer: "A towel", hint: "You dry yourself with it.", explanation: "A towel dries you and gets wetter in the process." },
        { question: "What has many keys but can't open a single lock?", options: ["A piano", "A keyboard", "Both", "Neither"], correctAnswer: "Both", hint: "Think of music.", explanation: "Both piano and computer keyboard have many keys but don't open locks." },
        { question: "What has four legs but can't walk?", options: ["A dog", "A chair", "A horse", "A cow"], correctAnswer: "A chair", hint: "Furniture.", explanation: "A chair has four legs but can't walk." }
      ];
      const puzzlesMedium = [
        { question: "A man walks into a bar and asks for water. The bartender pulls a gun. The man says thanks and leaves. Why?", options: ["He was thirsty", "He had hiccups", "He liked guns", "He was in a hurry"], correctAnswer: "He had hiccups", hint: "Scared him.", explanation: "The gun scared him, curing his hiccups!" },
        { question: "What starts with e, ends with e, and has one letter?", options: ["Eye", "Envelope", "Eel", "Echo"], correctAnswer: "Envelope", hint: "Contains a letter.", explanation: "Envelope starts/ends with e and contains a letter (mail)." },
        { question: "How many months have 28 days?", options: ["1", "6", "12", "None"], correctAnswer: "12", hint: "All have at least 28.", explanation: "All 12 months have at least 28 days." },
        { question: "If you overtake the second person in a race, what position are you in?", options: ["First", "Second", "Third", "Fourth"], correctAnswer: "Second", hint: "Overtaking second makes you second.", explanation: "You take their place, second!" },
        { question: "What word is spelled incorrectly in the dictionary?", options: ["Wrong", "Incorrectly", "Misspelled", "Error"], correctAnswer: "Incorrectly", hint: "Read the question carefully.", explanation: "The word 'incorrectly' is spelled 'i-n-c-o-r-r-e-c-t-l-y'!" }
      ];
      const puzzlesHard = [
        { question: "A farmer has 17 sheep. All but 9 die. How many left?", options: ["8", "9", "17", "0"], correctAnswer: "9", hint: "All except 9.", explanation: "All but 9 die, so 9 are alive." },
        { question: "What comes once in a minute, twice in a moment, never in a thousand years?", options: ["Time", "The letter m", "A second", "A thought"], correctAnswer: "The letter m", hint: "Look at spelling.", explanation: "Minute has one m, moment has two, thousand years has none." },
        { question: "You have 3 apples, you take 2. How many do you have?", options: ["1", "2", "3", "0"], correctAnswer: "2", hint: "You took 2.", explanation: "You took 2, so you have 2!" },
        { question: "A bat and ball cost $1.10 total. The bat costs $1 more than the ball. How much is the ball?", options: ["10 cents", "5 cents", "15 cents", "20 cents"], correctAnswer: "5 cents", hint: "Don't just subtract 1!", explanation: "Ball is 5 cents, bat $1.05 → total $1.10!" },
        { question: "What five-letter word becomes shorter when you add two letters?", options: ["Short", "Long", "Small", "Tall"], correctAnswer: "Short", hint: "Add 'er'?", explanation: "Add 'er' to 'short' to make 'shorter'!" }
      ];
      const puzzlesInsane = [
        { question: "Two men play five games of chess. Each wins the same number, no draws. How?", options: ["Impossible", "They weren't playing each other", "One cheated", "They played twice"], correctAnswer: "They weren't playing each other", hint: "Opponents not specified.", explanation: "They were playing other people, not each other!" },
        { question: "A lily pad doubles in size every day. In 48 days it covers the whole lake. On which day was it half the lake?", options: ["24", "47", "46", "48"], correctAnswer: "47", hint: "Doubles daily.", explanation: "Half the lake is day 47, since it doubles to full on day48!" },
        { question: "What is special about the number 8549176320?", options: ["It's prime", "Digits are in alphabetical order (English)", "Sum is 45", "All digits unique"], correctAnswer: "Digits are in alphabetical order (English)", hint: "Eight, Five, Four, Nine...", explanation: "The English names are in alphabetical order: Eight, Five, Four, Nine, One, Seven, Six, Three, Two, Zero." },
        { question: "What room has no windows, no doors, no walls, no floor?", options: ["A bedroom", "A mushroom", "A classroom", "A bathroom"], correctAnswer: "A mushroom", hint: "Play on words.", explanation: "Mushroom has 'room' but no actual room!" },
        { question: "What can you catch but not throw?", options: ["A ball", "A cold", "A frisbee", "A fish"], correctAnswer: "A cold", hint: "Sickness.", explanation: "You catch a cold, but you can't throw it!" }
      ];

      const pool = difficulty === "easy" ? puzzlesEasy : difficulty === "medium" ? puzzlesMedium : difficulty === "hard" ? puzzlesHard : puzzlesInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "general-knowledge": {
      const gkEasy = [
        { question: "How many continents are there?", options: ["5", "6", "7", "8"], correctAnswer: "7", hint: "Africa, Antarctica, Asia, Australia, Europe, North America, South America.", explanation: "There are 7 continents." },
        { question: "Which is the largest mammal?", options: ["Elephant", "Blue whale", "Giraffe", "Hippopotamus"], correctAnswer: "Blue whale", hint: "Lives in the ocean.", explanation: "Blue whale is the largest mammal on Earth." },
        { question: "How many colors in a rainbow?", options: ["5", "6", "7", "8"], correctAnswer: "7", hint: "ROYGBIV.", explanation: "Rainbow has 7 colors." },
        { question: "What is the capital of France?", options: ["London", "Berlin", "Paris", "Madrid"], correctAnswer: "Paris", hint: "Eiffel Tower.", explanation: "Paris is the capital of France." },
        { question: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], correctAnswer: "Mars", hint: "Reddish color.", explanation: "Mars is the Red Planet." }
      ];
      const gkMedium = [
        { question: "Who wrote Romeo and Juliet?", options: ["Charles Dickens", "William Shakespeare", "Mark Twain", "Jane Austen"], correctAnswer: "William Shakespeare", hint: "Famous playwright.", explanation: "Shakespeare wrote Romeo and Juliet." },
        { question: "What is the currency of Japan?", options: ["Yuan", "Won", "Yen", "Ringgit"], correctAnswer: "Yen", hint: "Japanese currency.", explanation: "Japan's currency is the yen." },
        { question: "Which planet is closest to the Sun?", options: ["Venus", "Earth", "Mercury", "Mars"], correctAnswer: "Mercury", hint: "First planet.", explanation: "Mercury is closest to the Sun." },
        { question: "What is the tallest mountain in the world?", options: ["K2", "Everest", "Kangchenjunga", "Makalu"], correctAnswer: "Everest", hint: "Himalayas.", explanation: "Mount Everest is the world's tallest mountain." },
        { question: "How many bones are in the adult human body?", options: ["186", "206", "226", "246"], correctAnswer: "206", hint: "Around 200.", explanation: "Adults have 206 bones." }
      ];
      const gkHard = [
        { question: "What year did World War II end?", options: ["1943", "1944", "1945", "1946"], correctAnswer: "1945", hint: "V-J Day was 1945.", explanation: "World War II ended in 1945." },
        { question: "Who is credited with inventing the practical light bulb?", options: ["Nikola Tesla", "Thomas Edison", "Alexander Bell", "Isaac Newton"], correctAnswer: "Thomas Edison", hint: "Practical bulb.", explanation: "Edison developed a practical long-lasting incandescent light bulb." },
        { question: "What is the smallest country in the world?", options: ["Monaco", "Vatican City", "San Marino", "Liechtenstein"], correctAnswer: "Vatican City", hint: "In Rome.", explanation: "Vatican City is smallest by area and population." },
        { question: "What is the largest ocean on Earth?", options: ["Atlantic", "Indian", "Pacific", "Arctic"], correctAnswer: "Pacific", hint: "Biggest ocean.", explanation: "Pacific is the largest ocean." },
        { question: "Who painted the Mona Lisa?", options: ["Van Gogh", "Picasso", "Da Vinci", "Michelangelo"], correctAnswer: "Da Vinci", hint: "Renaissance artist.", explanation: "Leonardo da Vinci painted the Mona Lisa." }
      ];
      const gkInsane = [
        { question: "Which ancient wonder still exists?", options: ["Hanging Gardens", "Great Pyramid", "Statue of Zeus", "Colossus"], correctAnswer: "Great Pyramid", hint: "In Egypt.", explanation: "The Great Pyramid of Giza is the only surviving ancient wonder." },
        { question: "What is the longest river in the world?", options: ["Amazon", "Nile", "Yangtze", "Mississippi"], correctAnswer: "Nile", hint: "Flows north.", explanation: "The Nile is generally considered the world's longest river." },
        { question: "Who was the first person on the Moon?", options: ["Buzz Aldrin", "Neil Armstrong", "Yuri Gagarin", "John Glenn"], correctAnswer: "Neil Armstrong", hint: "Apollo 11.", explanation: "Neil Armstrong was first to walk on the Moon in 1969." },
        { question: "What is the hardest natural substance on Earth?", options: ["Gold", "Diamond", "Platinum", "Iron"], correctAnswer: "Diamond", hint: "Carbon.", explanation: "Diamond is the hardest natural substance." },
        { question: "What is the capital of Canada?", options: ["Toronto", "Montreal", "Ottawa", "Vancouver"], correctAnswer: "Ottawa", hint: "Not the biggest city.", explanation: "Ottawa is Canada's capital." }
      ];

      const pool = difficulty === "easy" ? gkEasy : difficulty === "medium" ? gkMedium : difficulty === "hard" ? gkHard : gkInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "aptitude": {
      const aptEasy = [
        { question: "A pen costs $3. How much for 5 pens?", options: ["$10", "$15", "$20", "$25"], correctAnswer: "$15", hint: "Multiply.", explanation: "3×5=15." },
        { question: "What is the average of 5, 10, 15?", options: ["8", "9", "10", "11"], correctAnswer: "10", hint: "Sum / count.", explanation: "(5+10+15)/3 = 30/3 =10." },
        { question: "You run 20 km in 2 hours. What's your speed in km/h?", options: ["5", "10", "15", "20"], correctAnswer: "10", hint: "Distance / time.", explanation: "20/2 =10 km/h." },
        { question: "What is 25% of 400?", options: ["50", "100", "150", "200"], correctAnswer: "100", hint: "A quarter.", explanation: "25% of 400 is 100." },
        { question: "If 3 workers take 6 days to paint a house, how many days for 6 workers?", options: ["1", "2", "3", "4"], correctAnswer: "3", hint: "Inverse proportion.", explanation: "Twice as many workers take half the time:3 days." }
      ];
      const aptMedium = [
        { question: "An item sells for $150 with 50% profit. What is the cost price?", options: ["$75", "$100", "$125", "$150"], correctAnswer: "$100", hint: "Selling price is 1.5× cost.", explanation: "150/1.5 =100." },
        { question: "Pipe A fills in 4 hours, Pipe B in 4 hours. Together?", options: ["1 hour", "2 hours", "3 hours", "4 hours"], correctAnswer: "2 hours", hint: "Rates add.", explanation: "1/4+1/4=1/2 per hour → 2 hours total." },
        { question: "What is 10% of 20% of 1000?", options: ["10", "20", "30", "40"], correctAnswer: "20", hint: "0.1 × 0.2 ×1000.", explanation: "0.1×0.2=0.02 → 0.02×1000=20." },
        { question: "The ratio of boys to girls is 2:3. 50 students total. How many girls?", options: ["20", "25", "30", "35"], correctAnswer: "30", hint: "5 parts total.", explanation: "Each part is 10, girls are 3×10=30." },
        { question: "A train 100m long passes a pole in 10 seconds. Speed in km/h?", options: ["24", "30", "36", "42"], correctAnswer: "36", hint: "m/s ×3.6 = km/h.", explanation: "10m/s ×3.6=36 km/h." }
      ];
      const aptHard = [
        { question: "Compound interest on $2000 at 10% for 2 years?", options: ["$300", "$400", "$420", "$450"], correctAnswer: "$420", hint: "A = P(1 + r/100)^n - P.", explanation: "A=2000×(1.1)² = 2000×1.21 =2420 → CI=420." },
        { question: "In how many ways can 4 people be arranged in a line?", options: ["12", "16", "20", "24"], correctAnswer: "24", hint: "4 factorial.", explanation: "4! =24." },
        { question: "Probability of getting two tails in two coin tosses?", options: ["1/2", "1/4", "1/8", "1/16"], correctAnswer: "1/4", hint: "Independent events.", explanation: "1/2 ×1/2 =1/4." },
        { question: "A can do a work in 5 days, B in 10 days. Together in how many days?", options: ["2", "3", "3.33", "4"], correctAnswer: "3.33", hint: "Work rates.", explanation: "1/5+1/10=3/10 per day → total 10/3 ≈3.33 days." },
        { question: "What is 15% of 120?", options: ["15", "18", "20", "22"], correctAnswer: "18", hint: "0.15 ×120.", explanation: "15% of120 is 18." }
      ];
      const aptInsane = [
        { question: "What is the sum of first 20 positive integers?", options: ["190", "200", "210", "220"], correctAnswer: "210", hint: "n(n+1)/2.", explanation: "20×21/2=210." },
        { question: "A car travels 120 km at 60 km/h, then 120 km at 40 km/h. Average speed?", options: ["45 km/h", "48 km/h", "50 km/h", "52 km/h"], correctAnswer: "48 km/h", hint: "Total distance / total time.", explanation: "Total distance 240 km; time 2+3=5h; 240/5=48 km/h." },
        { question: "What is the value of log10(1000)?", options: ["1", "2", "3", "4"], correctAnswer: "3", hint: "10^3=1000.", explanation: "log base10 of 1000 is 3." },
        { question: "If the cost of 12 apples is $60, what is the cost of 15 apples?", options: ["$65", "$70", "$75", "$80"], correctAnswer: "$75", hint: "Find cost per apple.", explanation: "1 apple is $5 → 15×5=75." },
        { question: "What is 2^10?", options: ["64", "128", "256", "1024"], correctAnswer: "1024", hint: "Power of two.", explanation: "2^10 =1024." }
      ];

      const pool = difficulty === "easy" ? aptEasy : difficulty === "medium" ? aptMedium : difficulty === "hard" ? aptHard : aptInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "iq-challenge": {
      const iqEasy = [
        { question: "Next number: 5, 10,15,20,?", options: ["22", "24", "25", "26"], correctAnswer: "25", hint: "Add 5 each time.", explanation: "20+5=25." },
        { question: "Circle is to sphere as square is to?", options: ["Cube", "Rectangle", "Triangle", "Pyramid"], correctAnswer: "Cube", hint: "2D to 3D.", explanation: "A square's 3D counterpart is a cube." },
        { question: "Odd one out: Dog, Cat, Fish, Cow", options: ["Dog", "Cat", "Fish", "Cow"], correctAnswer: "Fish", hint: "Mammals vs fish.", explanation: "Fish is not a mammal, others are." },
        { question: "If 3x =9, x=?", options: ["2", "3", "4", "5"], correctAnswer: "3", hint: "Divide both sides by3.", explanation: "x=9/3=3." },
        { question: "Which number is smallest: 0.5,0.45,0.55,0.4?", options: ["0.5", "0.45", "0.55", "0.4"], correctAnswer: "0.4", hint: "Look at decimals.", explanation: "0.4 is the smallest." }
      ];
      const iqMedium = [
        { question: "Rearrange 'ELBOW' to get a body part:?", options: ["BOWEL", "BELOW", "ELBOW", "BLOW"], correctAnswer: "ELBOW", hint: "It's already a body part!", explanation: "'ELBOW' is a body part." },
        { question: "Which number doesn't belong: 1,4,9,16,25,35,49?", options: ["25", "35", "49", "16"], correctAnswer: "35", hint: "Perfect squares.", explanation: "35 isn't a perfect square; others are squares." },
        { question: "Finger is to hand as leaf is to?", options: ["Twig", "Branch", "Tree", "Flower"], correctAnswer: "Twig", hint: "Part to part.", explanation: "Finger is to hand as leaf is to twig." },
        { question: "What is next: Z, Y, X, W,?", options: ["V", "U", "T", "S"], correctAnswer: "V", hint: "Backwards alphabet.", explanation: "Backwards: Z,Y,X,W,V." },
        { question: "If a=b and b=c, then a=c. What property?", options: ["Transitive", "Symmetric", "Reflexive", "Distributive"], correctAnswer: "Transitive", hint: "Property name.", explanation: "Transitive property." }
      ];
      const iqHard = [
        { question: "Next number: 1,4,9,16,25,?", options: ["30", "35", "36", "49"], correctAnswer: "36", hint: "Perfect squares.", explanation: "6² =36." },
        { question: "Clock shows 9:00, how many degrees between hands?", options: ["60", "90", "120", "150"], correctAnswer: "90", hint: "Right angle.", explanation: "90 degrees." },
        { question: "Odd one out: Rectangle, Square, Circle, Parallelogram", options: ["Rectangle", "Square", "Circle", "Parallelogram"], correctAnswer: "Circle", hint: "Sides vs no sides.", explanation: "Circle has no sides, others are quadrilaterals." },
        { question: "What is 20% of 50% of 600?", options: ["50", "60", "70", "80"], correctAnswer: "60", hint: "0.2 × 0.5 ×600.", explanation: "0.2×0.5=0.1 →0.1×600=60." },
        { question: "Next in pattern: 2, 4, 8,16,?", options: ["24", "32", "40", "48"], correctAnswer: "32", hint: "Double each time.", explanation: "16×2=32." }
      ];
      const iqInsane = [
        { question: "Next number: 8,27,64,125,?", options: ["200", "216", "250", "300"], correctAnswer: "216", hint: "Cubes.", explanation: "6³=216." },
        { question: "Today is Monday, 100 days later?", options: ["Wednesday", "Thursday", "Friday", "Saturday"], correctAnswer: "Wednesday", hint: "100 mod7=2.", explanation: "Monday +2=Wednesday." },
        { question: "What comes next: O,T,T,F,F,S,S,E,?", options: ["O", "N", "E", "T"], correctAnswer: "N", hint: "One,Two,Three...", explanation: "First letters:One,Two,...,Eight,Nine → N for Nine." },
        { question: "If you fold a square paper in half diagonally, what shape?", options: ["Rectangle", "Triangle", "Pentagon", "Hexagon"], correctAnswer: "Triangle", hint: "Two triangles.", explanation: "A triangle." },
        { question: "What is the sum of angles in a triangle?", options: ["90 degrees", "180 degrees", "270 degrees", "360 degrees"], correctAnswer: "180 degrees", hint: "Triangle angles.", explanation: "Sum is always 180 degrees." }
      ];

      const pool = difficulty === "easy" ? iqEasy : difficulty === "medium" ? iqMedium : difficulty === "hard" ? iqHard : iqInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "memory-training": {
      const memEasy = [
        { question: "How many days in a week?", options: ["5", "6", "7", "8"], correctAnswer: "7", hint: "Monday to Sunday.", explanation: "7 days in a week." },
        { question: "What color is grass?", options: ["Blue", "Green", "Red", "Yellow"], correctAnswer: "Green", hint: "Common color.", explanation: "Grass is typically green." },
        { question: "How many legs does a dog usually have?", options: ["2", "3", "4", "5"], correctAnswer: "4", hint: "Quadruped.", explanation: "Dogs usually have 4 legs." },
        { question: "What is the first month of the year?", options: ["February", "January", "March", "April"], correctAnswer: "January", hint: "January is first.", explanation: "January is the first month." },
        { question: "What do we use to write on paper?", options: ["Fork", "Pen", "Spoon", "Plate"], correctAnswer: "Pen", hint: "Writing instrument.", explanation: "Pen is used to write on paper." }
      ];
      const memMedium = [
        { question: "Capital of France?", options: ["London", "Berlin", "Paris", "Madrid"], correctAnswer: "Paris", hint: "Eiffel Tower.", explanation: "Paris is France's capital." },
        { question: "Hours in a day?", options: ["12", "24", "36", "48"], correctAnswer: "24", hint: "Full day.", explanation: "24 hours in a day." },
        { question: "What is 5×9?", options: ["35", "40", "45", "50"], correctAnswer: "45", hint: "Times tables.", explanation: "5×9=45." },
        { question: "How many letters in the English alphabet?", options: ["24", "25", "26", "27"], correctAnswer: "26", hint: "A to Z.", explanation: "26 letters in English alphabet." },
        { question: "What is the largest planet?", options: ["Earth", "Jupiter", "Saturn", "Neptune"], correctAnswer: "Jupiter", hint: "Gas giant.", explanation: "Jupiter is the largest planet." }
      ];
      const memHard = [
        { question: "Chemical symbol for water?", options: ["H2O", "CO2", "O2", "H2"], correctAnswer: "H2O", hint: "Hydrogen and oxygen.", explanation: "Water is H2O." },
        { question: "Who discovered gravity?", options: ["Einstein", "Newton", "Galileo", "Tesla"], correctAnswer: "Newton", hint: "Apple story.", explanation: "Isaac Newton is famous for gravity." },
        { question: "Bones in adult human body?", options: ["186", "206", "226", "246"], correctAnswer: "206", hint: "Around 200.", explanation: "206 bones in adults." },
        { question: "What is the smallest prime number?", options: ["1", "2", "3", "5"], correctAnswer: "2", hint: "Only even prime.", explanation: "2 is the smallest prime number." },
        { question: "What gas do plants absorb?", options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"], correctAnswer: "Carbon dioxide", hint: "Photosynthesis.", explanation: "Plants absorb CO2." }
      ];
      const memInsane = [
        { question: "Speed of light in vacuum approx?", options: ["300,000 km/s", "150,000 km/s", "450,000 km/s", "600,000 km/s"], correctAnswer: "300,000 km/s", hint: "Very fast!", explanation: "Speed of light is about 300,000 km/s." },
        { question: "Titanic sank in what year?", options: ["1910", "1912", "1914", "1916"], correctAnswer: "1912", hint: "Early 20th century.", explanation: "Titanic sank in 1912." },
        { question: "Largest organ in the human body?", options: ["Brain", "Liver", "Skin", "Heart"], correctAnswer: "Skin", hint: "Covers your whole body.", explanation: "Skin is the largest organ." },
        { question: "What is the freezing point of water in Celsius?", options: ["0°C", "10°C", "100°C", "-10°C"], correctAnswer: "0°C", hint: "Ice forms.", explanation: "Water freezes at 0 degrees Celsius." },
        { question: "How many continents are there?", options: ["5", "6", "7", "8"], correctAnswer: "7", hint: "Remember them!", explanation: "There are seven continents." }
      ];

      const pool = difficulty === "easy" ? memEasy : difficulty === "medium" ? memMedium : difficulty === "hard" ? memHard : memInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "chess-tactics": {
      const chessEasy = [
        { question: "Squares on a chessboard?", options: ["32", "64", "81", "100"], correctAnswer: "64", hint: "8×8.", explanation: "8×8=64 squares." },
        { question: "Which piece moves only diagonally?", options: ["Rook", "Bishop", "Knight", "Pawn"], correctAnswer: "Bishop", hint: "Same color squares.", explanation: "Bishops move only diagonally." },
        { question: "Goal of chess?", options: ["Capture all pawns", "Checkmate the king", "Capture queen", "Move all pieces"], correctAnswer: "Checkmate the king", hint: "King safety.", explanation: "The goal is to checkmate the opponent's king." },
        { question: "How many pieces does each player start with?", options: ["12", "14", "16", "18"], correctAnswer: "16", hint: "8 pawns + 8 others.", explanation: "Each player starts with 16 pieces." },
        { question: "Which is the most powerful piece?", options: ["King", "Queen", "Rook", "Bishop"], correctAnswer: "Queen", hint: "Combines rook and bishop.", explanation: "The queen is the most powerful." }
      ];
      const chessMedium = [
        { question: "King in check and can't get out?", options: ["Stalemate", "Checkmate", "Draw", "Resign"], correctAnswer: "Checkmate", hint: "Game over.", explanation: "That's checkmate." },
        { question: "Piece moves in L-shape?", options: ["Queen", "Rook", "Knight", "King"], correctAnswer: "Knight", hint: "L-shape.", explanation: "Knight moves in an L-shape." },
        { question: "Max queens a player can have on the board?", options: ["1", "2", "8", "9"], correctAnswer: "9", hint: "Promote pawns.", explanation: "1 original +8 promoted pawns =9 queens." },
        { question: "What is a draw called when the king is NOT in check but has no legal moves?", options: ["Checkmate", "Stalemate", "Draw", "Resignation"], correctAnswer: "Stalemate", hint: "Not in check but stuck.", explanation: "That's a stalemate." },
        { question: "How many pawns does each player start with?", options: ["6", "7", "8", "9"], correctAnswer: "8", hint: "Row of pawns.", explanation: "Each player starts with 8 pawns." }
      ];
      const chessHard = [
        { question: "What is castling?", options: ["Move king two squares and rook next to it", "Swap queen and rook", "Capture en passant", "Promote pawn"], correctAnswer: "Move king two squares and rook next to it", hint: "King safety.", explanation: "Castling moves king and rook to safety." },
        { question: "What is en passant?", options: ["Special pawn capture", "Checkmate pattern", "Draw rule", "King move"], correctAnswer: "Special pawn capture", hint: "Pawn moves two squares.", explanation: "En passant is a special pawn capture." },
        { question: "What is a fork?", options: ["Piece attacks two+ pieces at once", "A draw", "Checkmate with two rooks", "Exchange pieces"], correctAnswer: "Piece attacks two+ pieces at once", hint: "Multiple attacks.", explanation: "A fork attacks two pieces at once." },
        { question: "What is a pin?", options: ["A piece can't move without exposing a more valuable one", "A draw", "Checkmate", "A pawn move"], correctAnswer: "A piece can't move without exposing a more valuable one", hint: "Tied down.", explanation: "That's a pin." },
        { question: "What does check mean?", options: ["King is attacked", "Game over", "Draw", "King is safe"], correctAnswer: "King is attacked", hint: "King is in danger.", explanation: "Check means the king is under attack." }
      ];
      const chessInsane = [
        { question: "Minimum moves to checkmate with king+queen vs king?", options: ["5", "10", "15", "20"], correctAnswer: "10", hint: "Force king to edge.", explanation: "Approximately 10 moves with optimal play." },
        { question: "What is zugzwang?", options: ["Any move worsens your position", "Checkmate pattern", "Draw", "Pawn promotion"], correctAnswer: "Any move worsens your position", hint: "Must move but don't want to.", explanation: "Zugzwang: any move makes position worse." },
        { question: "What is Scholar's Mate?", options: ["Checkmate in 4 moves", "Checkmate with two bishops", "Stalemate trick", "Endgame technique"], correctAnswer: "Checkmate in 4 moves", hint: "Quick checkmate.", explanation: "Scholar's Mate is checkmate in 4 moves." },
        { question: "What is a skewer?", options: ["An attack where a valuable piece is in front of a less valuable one", "A draw", "Checkmate", "A pawn move"], correctAnswer: "An attack where a valuable piece is in front of a less valuable one", hint: "Similar to a pin but reversed.", explanation: "Skewer is when a more valuable piece is in front of a less valuable one, forcing the front piece to move." },
        { question: "What is promotion?", options: ["Pawn reaches last rank and becomes another piece", "Checkmate", "Draw", "King move"], correctAnswer: "Pawn reaches last rank and becomes another piece", hint: "Pawn promotion.", explanation: "When a pawn reaches the last rank, it's promoted!" }
      ];

      const pool = difficulty === "easy" ? chessEasy : difficulty === "medium" ? chessMedium : difficulty === "hard" ? chessHard : chessInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "word-games": {
      const wgEasy = [
        { question: "Synonym for \"happy\"?", options: ["Sad", "Joyful", "Angry", "Tired"], correctAnswer: "Joyful", hint: "Same meaning.", explanation: "Happy and joyful are synonyms." },
        { question: "Antonym of \"big\"?", options: ["Large", "Small", "Tall", "Wide"], correctAnswer: "Small", hint: "Opposite meaning.", explanation: "Small is opposite of big." },
        { question: "Which is a noun: Run, Jump, Table, Sing?", options: ["Run", "Jump", "Table", "Sing"], correctAnswer: "Table", hint: "Person/place/thing.", explanation: "Table is a thing, a noun." },
        { question: "What is the plural of \"cat\"?", options: ["Cats", "Cat", "Cates", "Catts"], correctAnswer: "Cats", hint: "Add s.", explanation: "Plural of cat is cats." },
        { question: "Which word is a verb?", options: ["Dog", "Eat", "House", "Blue"], correctAnswer: "Eat", hint: "Action word.", explanation: "Eat is an action (verb)." }
      ];
      const wgMedium = [
        { question: "Anagram of \"listen\"?", options: ["Silent", "Lister", "Enlist", "Tinsel"], correctAnswer: "Silent", hint: "Same letters.", explanation: "Listen rearranged is silent." },
        { question: "One who teaches is a?", options: ["Student", "Teacher", "Doctor", "Engineer"], correctAnswer: "Teacher", hint: "Add -er.", explanation: "Teacher is one who teaches." },
        { question: "Compound word?", options: ["Cat", "Dog", "Sunflower", "Book"], correctAnswer: "Sunflower", hint: "Two words in one.", explanation: "Sun+flower=sunflower." },
        { question: "What is a group of lions called?", options: ["Herd", "Pack", "Pride", "School"], correctAnswer: "Pride", hint: "Lions live in this.", explanation: "A group of lions is a pride." },
        { question: "What is the past tense of \"walk\"?", options: ["Walk", "Walked", "Walking", "Walks"], correctAnswer: "Walked", hint: "Add -ed.", explanation: "Past tense is walked." }
      ];
      const wgHard = [
        { question: "Meaning of \"ambiguous\"?", options: ["Clear", "Unclear/multiple meanings", "Bright", "Dark"], correctAnswer: "Unclear/multiple meanings", hint: "Not clear.", explanation: "Ambiguous means unclear or open to multiple meanings." },
        { question: "What is a palindrome?", options: ["Word reads same forwards/backwards", "Word with no vowels", "Word with all vowels", "Long word"], correctAnswer: "Word reads same forwards/backwards", hint: "Racecar!", explanation: "Palindrome reads same backwards, like racecar." },
        { question: "Collective noun for geese?", options: ["Herd", "Flock", "Gaggle", "School"], correctAnswer: "Gaggle", hint: "Geese group.", explanation: "A group of geese is a gaggle." },
        { question: "What is a simile?", options: ["Comparison using like or as", "Comparison without like/as", "Personification", "Hyperbole"], correctAnswer: "Comparison using like or as", hint: "Like or as.", explanation: "A simile uses 'like' or 'as' to compare." },
        { question: "What is alliteration?", options: ["Same starting sound for nearby words", "Same ending sound", "Rhyming words", "Long words"], correctAnswer: "Same starting sound for nearby words", hint: "Peter Piper...", explanation: "Alliteration is same starting sounds, like Peter Piper." }
      ];
      const wgInsane = [
        { question: "Which is spelled correctly?", options: ["Accommodate", "Acommodate", "Accomodate", "Acomodate"], correctAnswer: "Accommodate", hint: "Double c and double m.", explanation: "Accommodate is correct (double c, double m)." },
        { question: "Meaning of \"ephemeral\"?", options: ["Permanent", "Lasting a very short time", "Large", "Small"], correctAnswer: "Lasting a very short time", hint: "Short-lived.", explanation: "Ephemeral means very short-lived." },
        { question: "Longest English word (per Guinness)?", options: ["Antidisestablishmentarianism", "Pneumonoultramicroscopicsilicovolcanoconiosis", "Floccinaucinihilipilification", "Sesquipedalian"], correctAnswer: "Pneumonoultramicroscopicsilicovolcanoconiosis", hint: "Lung disease from volcanic ash.", explanation: "That's the longest!" },
        { question: "What is a euphemism?", options: ["A milder word for something harsh", "A harsh word for something mild", "A synonym", "An antonym"], correctAnswer: "A milder word for something harsh", hint: "Passed away instead of died.", explanation: "Euphemisms are milder terms." },
        { question: "What is an oxymoron?", options: ["Two contradictory terms together", "Two similar terms together", "A long word", "A short word"], correctAnswer: "Two contradictory terms together", hint: "Jumbo shrimp!", explanation: "Oxymoron combines opposite terms, like jumbo shrimp." }
      ];

      const pool = difficulty === "easy" ? wgEasy : difficulty === "medium" ? wgMedium : difficulty === "hard" ? wgHard : wgInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "english-grammar": {
      const egEasy = [
        { question: "Which is a verb: Cat, Run, Red, House?", options: ["Cat", "Run", "Red", "House"], correctAnswer: "Run", hint: "Action word.", explanation: "Run is an action (verb)." },
        { question: "Pronoun for a boy: ___ is happy?", options: ["She", "He", "It", "They"], correctAnswer: "He", hint: "Male pronoun.", explanation: "He is the pronoun for a boy." },
        { question: "Plural of \"dog\"?", options: ["Dog", "Dogs", "Doges", "Doggs"], correctAnswer: "Dogs", hint: "Add s.", explanation: "Plural of dog is dogs." },
        { question: "Which is an adjective?", options: ["Run", "Quick", "Happily", "He"], correctAnswer: "Quick", hint: "Describes a noun.", explanation: "Quick is an adjective (describes nouns)." },
        { question: "Which article goes before a vowel sound?", options: ["A", "An", "The", "No article"], correctAnswer: "An", hint: "Vowel sound.", explanation: "An is used before vowel sounds." }
      ];
      const egMedium = [
        { question: "Correct sentence:", options: ["She go to school", "She goes to school", "She going to school", "She gone to school"], correctAnswer: "She goes to school", hint: "Third person singular.", explanation: "Third person singular uses 'goes'." },
        { question: "Past tense of \"eat\"?", options: ["Eated", "Eats", "Ate", "Eaten"], correctAnswer: "Ate", hint: "Irregular verb.", explanation: "Past tense of eat is ate." },
        { question: "Punctuation for questions?", options: [".", "!", "?", ","], correctAnswer: "?", hint: "Question mark.", explanation: "Questions end with a question mark." },
        { question: "What is a conjunction?", options: ["Connects words/phrases", "Describes a noun", "Action word", "Person/place/thing"], correctAnswer: "Connects words/phrases", hint: "And/but/or.", explanation: "Conjunctions connect things, like and, but, or." },
        { question: "Which is a preposition?", options: ["Run", "In", "Happy", "Quickly"], correctAnswer: "In", hint: "Shows position.", explanation: "In is a preposition, shows position." }
      ];
      const egHard = [
        { question: "Correct sentence:", options: ["Its a beautiful day", "It's a beautiful day", "Its' a beautiful day", "Its's a beautiful day"], correctAnswer: "It's a beautiful day", hint: "Contraction for it is.", explanation: "It's is a contraction for 'it is'." },
        { question: "What is a subordinate clause?", options: ["Complete sentence", "Cannot stand alone as a sentence", "No verb", "No subject"], correctAnswer: "Cannot stand alone as a sentence", hint: "Dependent clause.", explanation: "Subordinate clauses depend on a main clause and can't stand alone." },
        { question: "Which is an adverb?", options: ["Quick", "Quickly", "Quicker", "Quickest"], correctAnswer: "Quickly", hint: "Usually ends in -ly.", explanation: "Adverbs often end in -ly; quickly is an adverb." },
        { question: "Subject-verb agreement: The group ___ going.", options: ["Is", "Are", "Am", "Be"], correctAnswer: "Is", hint: "Collective noun.", explanation: "Collective nouns (group) take singular verbs in American English." },
        { question: "What is the past participle of \"write\"?", options: ["Write", "Writes", "Wrote", "Written"], correctAnswer: "Written", hint: "Have written.", explanation: "Past participle is written." }
      ];
      const egInsane = [
        { question: "Subjunctive mood is used for:", options: ["Stating facts", "Wishes, hypotheticals, demands", "Asking questions", "Giving commands"], correctAnswer: "Wishes, hypotheticals, demands", hint: "If I were...", explanation: "Subjunctive is used for wishes, hypotheticals (e.g., 'If I were rich')." },
        { question: "Correct:", options: ["The group is going", "The group are going", "The group am going", "The group be going"], correctAnswer: "The group is going", hint: "Collective noun singular.", explanation: "Group is singular in American English." },
        { question: "What is a dangling modifier?", options: ["Modifier doesn't clearly refer to anything", "Modifier at end of sentence", "Too long modifier", "Unnecessary modifier"], correctAnswer: "Modifier doesn't clearly refer to anything", hint: "Nothing to modify.", explanation: "Dangling modifiers don't clearly modify anything in the sentence." },
        { question: "What is the passive voice?", options: ["Subject does the action", "Subject receives the action", "Questions only", "Commands only"], correctAnswer: "Subject receives the action", hint: "The ball was hit.", explanation: "In passive voice, the subject receives the action (e.g., 'The ball was hit by the boy')." },
        { question: "What is a gerund?", options: ["Verb form ending in -ing used as a noun", "Verb form ending in -ed", "Noun form ending in -ly", "Adjective form ending in -ing"], correctAnswer: "Verb form ending in -ing used as a noun", hint: "Swimming is fun.", explanation: "A gerund is a verb + -ing used as a noun, like swimming in 'Swimming is fun'." }
      ];

      const pool = difficulty === "easy" ? egEasy : difficulty === "medium" ? egMedium : difficulty === "hard" ? egHard : egInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "science": {
      const scienceEasy = [
        { question: "Gas that plants absorb?", options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"], correctAnswer: "Carbon dioxide", hint: "Photosynthesis.", explanation: "Plants absorb carbon dioxide during photosynthesis." },
        { question: "Closest planet to the Sun?", options: ["Venus", "Earth", "Mercury", "Mars"], correctAnswer: "Mercury", hint: "First planet.", explanation: "Mercury is closest to the Sun." },
        { question: "Boiling point of water in Celsius?", options: ["80", "90", "100", "110"], correctAnswer: "100", hint: "Standard temp.", explanation: "Water boils at 100°C at standard pressure." },
        { question: "What do plants produce during photosynthesis?", options: ["Carbon dioxide", "Oxygen", "Nitrogen", "Hydrogen"], correctAnswer: "Oxygen", hint: "We breathe it!", explanation: "Plants produce oxygen." },
        { question: "What is the hardest natural substance?", options: ["Gold", "Diamond", "Platinum", "Iron"], correctAnswer: "Diamond", hint: "Carbon.", explanation: "Diamond is the hardest natural substance." }
      ];
      const scienceMedium = [
        { question: "Powerhouse of the cell?", options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi apparatus"], correctAnswer: "Mitochondria", hint: "Energy production.", explanation: "Mitochondria produce ATP, the cell's energy currency." },
        { question: "Chemical symbol for gold?", options: ["Go", "Gd", "Au", "Ag"], correctAnswer: "Au", hint: "Latin 'aurum'.", explanation: "Gold's symbol is Au, from Latin aurum." },
        { question: "Force that pulls objects to Earth?", options: ["Magnetism", "Friction", "Gravity", "Nuclear force"], correctAnswer: "Gravity", hint: "Keeps us grounded.", explanation: "Gravity is the force pulling objects toward Earth." },
        { question: "What is the chemical symbol for silver?", options: ["Si", "Ag", "Au", "S"], correctAnswer: "Ag", hint: "Latin 'argentum'.", explanation: "Silver's symbol is Ag, from Latin argentum." },
        { question: "What is water made of?", options: ["Hydrogen and oxygen", "Carbon and oxygen", "Nitrogen and oxygen", "Hydrogen and nitrogen"], correctAnswer: "Hydrogen and oxygen", hint: "H2O.", explanation: "Water is H2O: two hydrogen, one oxygen." }
      ];
      const scienceHard = [
        { question: "pH of a neutral solution?", options: ["0", "7", "14", "10"], correctAnswer: "7", hint: "Middle of pH scale.", explanation: "Neutral is pH 7." },
        { question: "Most abundant gas in Earth's atmosphere?", options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Argon"], correctAnswer: "Nitrogen", hint: "78% of air.", explanation: "Nitrogen makes up ~78% of the atmosphere." },
        { question: "Unit of electrical resistance?", options: ["Volt", "Ampere", "Ohm", "Watt"], correctAnswer: "Ohm", hint: "Ω symbol.", explanation: "Ohm is the unit of resistance." },
        { question: "What is the speed of light approximately?", options: ["300,000 km/s", "150,000 km/s", "450,000 km/s", "600,000 km/s"], correctAnswer: "300,000 km/s", hint: "Very fast.", explanation: "Speed of light is about 300,000 km/s in vacuum." },
        { question: "What do we call animals that eat only plants?", options: ["Carnivores", "Herbivores", "Omnivores", "Insectivores"], correctAnswer: "Herbivores", hint: "Plant eaters.", explanation: "Herbivores eat only plants." }
      ];
      const scienceInsane = [
        { question: "General relativity is about?", options: ["Gravity and spacetime", "Electromagnetism", "Quantum mechanics", "Thermodynamics"], correctAnswer: "Gravity and spacetime", hint: "Einstein.", explanation: "Einstein's general relativity describes gravity as curved spacetime." },
        { question: "What is a quark?", options: ["Star type", "Fundamental particle", "Plant type", "Measurement unit"], correctAnswer: "Fundamental particle", hint: "Makes protons/neutrons.", explanation: "Quarks are fundamental particles that make up protons and neutrons." },
        { question: "Second law of thermodynamics?", options: ["Energy cannot be created/destroyed", "Isolated system's entropy always increases", "F=ma", "Action/reaction"], correctAnswer: "Isolated system's entropy always increases", hint: "Disorder increases.", explanation: "Second law: entropy of isolated systems tends to increase." },
        { question: "What is the atomic number of carbon?", options: ["4", "6", "8", "12"], correctAnswer: "6", hint: "Periodic table.", explanation: "Carbon's atomic number is 6." },
        { question: "What is the powerhouse of the cell again?", options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi"], correctAnswer: "Mitochondria", hint: "Energy!", explanation: "Mitochondria are the powerhouses!" }
      ];

      const pool = difficulty === "easy" ? scienceEasy : difficulty === "medium" ? scienceMedium : difficulty === "hard" ? scienceHard : scienceInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "history": {
      const historyEasy = [
        { question: "First US president?", options: ["Lincoln", "Washington", "Jefferson", "Adams"], correctAnswer: "Washington", hint: "Father of his country.", explanation: "George Washington was first US president." },
        { question: "Columbus reached Americas in what year?", options: ["1490", "1492", "1494", "1496"], correctAnswer: "1492", hint: "Three ships.", explanation: "Columbus reached the Americas in 1492." },
        { question: "Ancient civilization that built pyramids?", options: ["Greek", "Roman", "Egyptian", "Mesopotamian"], correctAnswer: "Egyptian", hint: "Giza pyramids.", explanation: "Ancient Egyptians built pyramids." },
        { question: "When did the US declare independence?", options: ["1774", "1776", "1778", "1780"], correctAnswer: "1776", hint: "July 4th.", explanation: "Declaration of Independence in 1776." },
        { question: "Who was the 16th US president?", options: ["Lincoln", "Washington", "Jefferson", "Jackson"], correctAnswer: "Lincoln", hint: "Abolished slavery.", explanation: "Abraham Lincoln was 16th president." }
      ];
      const historyMedium = [
        { question: "Event that started WWI?", options: ["Assassination of Franz Ferdinand", "Invasion of Poland", "Pearl Harbor", "French Revolution"], correctAnswer: "Assassination of Franz Ferdinand", hint: "Sarajevo.", explanation: "The assassination in 1914 started WWI." },
        { question: "Leader of Nazi Germany?", options: ["Mussolini", "Hitler", "Stalin", "Tojo"], correctAnswer: "Hitler", hint: "Third Reich.", explanation: "Adolf Hitler was leader of Nazi Germany." },
        { question: "Berlin Wall fell in what year?", options: ["1987", "1988", "1989", "1990"], correctAnswer: "1989", hint: "Late 80s.", explanation: "Berlin Wall fell in 1989." },
        { question: "When was the French Revolution?", options: ["1779", "1789", "1799", "1809"], correctAnswer: "1789", hint: "Bastille Day.", explanation: "French Revolution started in 1789." },
        { question: "Who built the first successful airplane?", options: ["Wright brothers", "Edison", "Bell", "Tesla"], correctAnswer: "Wright brothers", hint: "Kitty Hawk.", explanation: "Wright brothers built first successful airplane in 1903." }
      ];
      const historyHard = [
        { question: "Main cause of American Civil War?", options: ["Taxes", "Slavery", "Trade", "Westward expansion"], correctAnswer: "Slavery", hint: "Core issue.", explanation: "Slavery was the core cause of the American Civil War." },
        { question: "Year of the Norman Conquest of England?", options: ["1056", "1066", "1076", "1086"], correctAnswer: "1066", hint: "Battle of Hastings.", explanation: "Norman Conquest was in 1066, Battle of Hastings." },
        { question: "Who was the first emperor of Rome?", options: ["Julius Caesar", "Augustus", "Nero", "Hadrian"], correctAnswer: "Augustus", hint: "First emperor.", explanation: "Augustus was first Roman emperor." },
        { question: "When did the Industrial Revolution begin?", options: ["Mid-1700s", "Mid-1800s", "Mid-1900s", "Early 2000s"], correctAnswer: "Mid-1700s", hint: "First in Britain.", explanation: "Industrial Revolution began in mid-1700s in Britain." },
        { question: "Who led India's independence movement with nonviolence?", options: ["Gandhi", "Nehru", "Patel", "Indira Gandhi"], correctAnswer: "Gandhi", hint: "Nonviolence.", explanation: "Mahatma Gandhi led India's nonviolent independence movement." }
      ];
      const historyInsane = [
        { question: "Treaty that ended WWI?", options: ["Versailles", "Paris", "Ghent", "Westphalia"], correctAnswer: "Versailles", hint: "1919.", explanation: "Treaty of Versailles ended WWI." },
        { question: "Dynasties of China: which was first?", options: ["Qin", "Han", "Shang", "Zhou"], correctAnswer: "Shang", hint: "Early dynasty.", explanation: "Shang dynasty (c. 1600–1046 BCE) is often considered the first historically confirmed Chinese dynasty." },
        { question: "Year of the Boston Tea Party?", options: ["1770", "1773", "1776", "1780"], correctAnswer: "1773", hint: "Protest on tea tax.", explanation: "Boston Tea Party was in 1773." },
        { question: "Who was the longest-reigning British monarch (as of 2025)?", options: ["Victoria", "Elizabeth II", "George III", "Henry VIII"], correctAnswer: "Elizabeth II", hint: "Reigned 70 years.", explanation: "Queen Elizabeth II reigned for 70 years (1952–2022)." },
        { question: "When was the Magna Carta signed?", options: ["1215", "1315", "1415", "1515"], correctAnswer: "1215", hint: "Great Charter.", explanation: "Magna Carta was signed in 1215." }
      ];

      const pool = difficulty === "easy" ? historyEasy : difficulty === "medium" ? historyMedium : difficulty === "hard" ? historyHard : historyInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "geography": {
      const geoEasy = [
        { question: "Largest ocean?", options: ["Atlantic", "Indian", "Pacific", "Arctic"], correctAnswer: "Pacific", hint: "Biggest ocean.", explanation: "Pacific Ocean is largest." },
        { question: "Longest river?", options: ["Amazon", "Nile", "Yangtze", "Mississippi"], correctAnswer: "Nile", hint: "Flows north.", explanation: "Nile is generally considered longest river." },
        { question: "Capital of USA?", options: ["New York", "Washington, D.C.", "Los Angeles", "Chicago"], correctAnswer: "Washington, D.C.", hint: "Not NYC!", explanation: "Washington, D.C., is US capital." },
        { question: "Which is a continent?", options: ["USA", "Africa", "Europe", "Both Africa and Europe"], correctAnswer: "Both Africa and Europe", hint: "Continents list.", explanation: "Africa and Europe are both continents!" },
        { question: "How many continents?", options: ["5", "6", "7", "8"], correctAnswer: "7", hint: "Seven!", explanation: "There are seven continents." }
      ];
      const geoMedium = [
        { question: "Capital of Japan?", options: ["Osaka", "Tokyo", "Kyoto", "Nagoya"], correctAnswer: "Tokyo", hint: "Largest city.", explanation: "Tokyo is capital of Japan." },
        { question: "Smallest continent?", options: ["Europe", "Australia", "Antarctica", "South America"], correctAnswer: "Australia", hint: "Oceania.", explanation: "Australia is smallest continent." },
        { question: "Largest desert?", options: ["Sahara", "Antarctic", "Arabian", "Gobi"], correctAnswer: "Antarctic", hint: "Cold desert!", explanation: "Antarctica is technically the largest desert!" },
        { question: "Country with the largest population?", options: ["India", "USA", "China", "Indonesia"], correctAnswer: "China", hint: "Most people.", explanation: "China has largest population (as of most data)." },
        { question: "Capital of Brazil?", options: ["São Paulo", "Rio de Janeiro", "Brasília", "Salvador"], correctAnswer: "Brasília", hint: "Modern capital.", explanation: "Brasília is Brazil's capital." }
      ];
      const geoHard = [
        { question: "Highest mountain?", options: ["K2", "Everest", "Kangchenjunga", "Makalu"], correctAnswer: "Everest", hint: "Himalayas.", explanation: "Mount Everest is highest mountain." },
        { question: "Largest rainforest?", options: ["Amazon", "Congo", "Southeast Asian", "Temperate"], correctAnswer: "Amazon", hint: "South America.", explanation: "Amazon rainforest is largest." },
        { question: "Capital of Canada?", options: ["Toronto", "Montreal", "Ottawa", "Vancouver"], correctAnswer: "Ottawa", hint: "Not the biggest.", explanation: "Ottawa is Canada's capital." },
        { question: "Longest mountain range?", options: ["Andes", "Himalayas", "Rockies", "Alps"], correctAnswer: "Andes", hint: "South America.", explanation: "Andes are the longest mountain range." },
        { question: "Country with the most islands (by some counts)?", options: ["Indonesia", "Philippines", "Sweden", "Finland"], correctAnswer: "Sweden", hint: "Scandinavian country.", explanation: "Sweden has the most islands by some counts (over 200,000)." }
      ];
      const geoInsane = [
        { question: "Deepest ocean trench?", options: ["Mariana", "Tonga", "Philippine", "Kermadec"], correctAnswer: "Mariana", hint: "Challenger Deep.", explanation: "Mariana Trench is the deepest ocean trench." },
        { question: "Smallest country by area?", options: ["Monaco", "Vatican City", "San Marino", "Liechtenstein"], correctAnswer: "Vatican City", hint: "In Rome.", explanation: "Vatican City is smallest country." },
        { question: "Largest lake by surface area?", options: ["Lake Superior", "Caspian Sea", "Lake Victoria", "Lake Huron"], correctAnswer: "Caspian Sea", hint: "Often called a sea.", explanation: "Caspian Sea is largest lake by surface area." },
        { question: "Most time zones of any country?", options: ["Russia", "USA", "China", "France"], correctAnswer: "France", hint: "Overseas territories!", explanation: "France has the most time zones because of its many overseas territories." },
        { question: "Capital of Australia?", options: ["Sydney", "Melbourne", "Canberra", "Brisbane"], correctAnswer: "Canberra", hint: "Not Sydney or Melbourne!", explanation: "Canberra is Australia's capital." }
      ];

      const pool = difficulty === "easy" ? geoEasy : difficulty === "medium" ? geoMedium : difficulty === "hard" ? geoHard : geoInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    case "visual-reasoning": {
      const vrEasy = [
        { question: "Next shape: □, □□, □□□,?", options: ["□", "□□", "□□□□", "□□□□□"], correctAnswer: "□□□□", hint: "Add one square each time.", explanation: "Each step adds one square: next is 4 squares." },
        { question: "Which is a triangle?", options: ["□", "△", "○", "◇"], correctAnswer: "△", hint: "Three sides.", explanation: "△ is a triangle." },
        { question: "Complete: Red, Orange, Yellow,?", options: ["Green", "Blue", "Indigo", "Violet"], correctAnswer: "Green", hint: "Rainbow order.", explanation: "Rainbow: Red, Orange, Yellow, Green..." },
        { question: "Which shape has 4 equal sides and right angles?", options: ["Rectangle", "Square", "Triangle", "Circle"], correctAnswer: "Square", hint: "Equal sides and right angles.", explanation: "Square has 4 equal sides and right angles." },
        { question: "Next color: Black, White, Black, White,?", options: ["Black", "White", "Gray", "Red"], correctAnswer: "Black", hint: "Alternating.", explanation: "Alternating colors: next is black." }
      ];
      const vrMedium = [
        { question: "Complete: 2, 4, 8, 16,?", options: ["24", "32", "40", "48"], correctAnswer: "32", hint: "Double each time.", explanation: "Each number is doubled: 16×2=32." },
        { question: "Which is a rotation of ▷?", options: ["◁", "▷", "▽", "All"], correctAnswer: "All", hint: "Rotations!", explanation: "All are rotations of ▷!" },
        { question: "Next shape: ○, ●, ○, ●,?", options: ["○", "●", "◐", "◑"], correctAnswer: "○", hint: "Alternating.", explanation: "Alternating between empty and filled circle: next is ○." },
        { question: "Which is a mirror image of \"A\"?", options: ["A", "∀", "Ʌ", "V"], correctAnswer: "A", hint: "A is symmetric.", explanation: "A is symmetric, so mirror image is A." },
        { question: "Next number: 1, 1, 2, 3,5,?", options: ["6", "7", "8", "9"], correctAnswer: "8", hint: "Fibonacci.", explanation: "Fibonacci sequence: each is sum of two before; 5+3=8." }
      ];
      const vrHard = [
        { question: "Complete: 1, 4, 9,16,25,?", options: ["30", "35", "36", "49"], correctAnswer: "36", hint: "Squares.", explanation: "Perfect squares:6²=36." },
        { question: "Which shape has no corners?", options: ["Square", "Circle", "Triangle", "Rectangle"], correctAnswer: "Circle", hint: "Round shape.", explanation: "A circle has no corners/vertices." },
        { question: "Next pattern: □■, ■□, □■,?", options: ["□□", "■■", "■□", "□■"], correctAnswer: "■□", hint: "Alternating pattern.", explanation: "Alternates between □■ and ■□: next is ■□." },
        { question: "How many sides does a hexagon have?", options: ["4", "5", "6", "7"], correctAnswer: "6", hint: "Hexa- means six.", explanation: "Hexagon has 6 sides." },
        { question: "Next number:3,6,9,12,?", options: ["13", "14", "15", "16"], correctAnswer: "15", hint: "Add 3.", explanation: "Add 3 each time:12+3=15." }
      ];
      const vrInsane = [
        { question: "Complete: 1,8,27,64,?", options: ["100", "125", "150", "175"], correctAnswer: "125", hint: "Cubes!", explanation: "Cubes: 1³,2³,...,5³=125." },
        { question: "Which is a net of a cube?", options: ["A 6-square cross shape", "A line of 6 squares", "A 3x2 rectangle", "All can be if folded correctly"], correctAnswer: "All can be if folded correctly", hint: "Cube nets.", explanation: "Multiple patterns can be nets of a cube." },
        { question: "Complete sequence: A1, B2, C3,?", options: ["D4", "E5", "C4", "D3"], correctAnswer: "D4", hint: "Letter + number.", explanation: "Next is D4." },
        { question: "How many triangles in a triangle divided into 4 small triangles?", options: ["4", "5", "6", "7"], correctAnswer: "5", hint: "4 small + 1 big.", explanation: "4 small triangles + 1 big one = 5 total!" },
        { question: "Next in pattern: 2,5,10,17,?", options: ["24", "25", "26", "27"], correctAnswer: "26", hint: "n² + 1.", explanation: "1²+1=2, 2²+1=5,..., 5²+1=26!" }
      ];

      const pool = difficulty === "easy" ? vrEasy : difficulty === "medium" ? vrMedium : difficulty === "hard" ? vrHard : vrInsane;
      const startIndex = (levelNumber-1)*3;
      const questions = [];
      for(let i=0; i<3; i++) questions.push(pool[(startIndex+i) % pool.length]);
      return questions;
    }

    default:
      return [
        { question: "What is 2+2?", options: ["3", "4", "5", "6"], correctAnswer: "4", hint: "Simple addition.", explanation: "2+2=4." },
        { question: "What color is the sky?", options: ["Red", "Blue", "Green", "Yellow"], correctAnswer: "Blue", hint: "Look up!", explanation: "The sky is usually blue." },
        { question: "How many fingers on a hand?", options: ["3", "4", "5", "6"], correctAnswer: "5", hint: "Count yours!", explanation: "Most people have 5 fingers on a hand." }
      ];
  }
}

// Helper to retry transient DB query failures (e.g. Neon serverless cold starts)
async function withRetry(fn, retries = 2, delayMs = 250) {
  let lastError;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (i < retries) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * (i + 1)));
      }
    }
  }
  throw lastError;
}

// Guard helper to get or insert the user.
// Wrapped in React cache() so multiple calls within the same server request are deduplicated.
export const requireUser = cache(async function requireUser() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) throw new Error("Unauthorized");

    // FAST PATH: check DB first with retry — skip expensive Clerk API call for returning users
    const userRows = await withRetry(() =>
      db.select().from(schema.users).where(eq(schema.users.clerkId, clerkId)).limit(1)
    );
    let user = userRows[0];

    if (user) {
      // User exists: just ensure profile/settings are bootstrapped (cheap reads)
      const [profileRows, userSettingsRows] = await Promise.all([
        withRetry(() => db.select().from(schema.profiles).where(eq(schema.profiles.userId, user.id)).limit(1)).catch(() => []),
        withRetry(() => db.select().from(schema.userSettings).where(eq(schema.userSettings.userId, user.id)).limit(1)).catch(() => []),
      ]);

      const profile = profileRows[0];
      const userSettings = userSettingsRows[0];

      // Create missing profile/settings in parallel (rare edge case)
      const bootstrapOps = [];
      if (!profile) {
        const emailName = user.email ? user.email.split("@")[0] : "user";
        bootstrapOps.push(
          db.insert(schema.profiles).values({
            userId: user.id,
            username: emailName,
            displayName: emailName,
            avatarUrl: "",
          }).catch(() => null)
        );
      }
      if (!userSettings) {
        bootstrapOps.push(
          db.insert(schema.userSettings).values({ userId: user.id }).catch(() => null)
        );
      }
      if (bootstrapOps.length > 0) await Promise.all(bootstrapOps);

      // Check and refill daily credit points if midnight has passed
      user = await checkAndRefillDailyCredits(user);

      return user;
    }

    // SLOW PATH: new user — fetch from Clerk to get real email/name/avatar
    const clerkUser = await currentUser();
    if (!clerkUser) throw new Error("User not found in Clerk");

    const primaryEmail = clerkUser.emailAddresses.find(e => e.id === clerkUser.primaryEmailAddressId)?.emailAddress;
    const emailName = primaryEmail ? primaryEmail.split("@")[0] : "user";
    const displayName = clerkUser.fullName || clerkUser.firstName || emailName;
    const avatarUrl = clerkUser.imageUrl || clerkUser.profileImageUrl || "";

    // Insert new user
    const [inserted] = await db.insert(schema.users).values({
      clerkId,
      email: primaryEmail || `${clerkId}@clerk.user`,
      role: "user",
      creditPoints: 50,
    }).returning();
    user = inserted;

    // Bootstrap profile and settings in parallel
    await Promise.all([
      db.insert(schema.profiles).values({
        userId: user.id,
        username: clerkUser.username || emailName,
        displayName,
        avatarUrl,
      }).catch(() => null),
      db.insert(schema.userSettings).values({ userId: user.id }).catch(() => null),
    ]);

    return user;
  } catch (error) {
    throw error;
  }
});

// Get user header details (Streak, Points, WP, Premium, Quota)
export async function getUserDashboardState() {
  try {
    const user = await requireUser();

    // Run all DB reads in parallel for maximum speed
    const [
      profile,
      streakRow,
      points,
      lbEntry,
      paymentsList,
      generatedCountRes,
    ] = await Promise.all([
      db.query.profiles.findFirst({ where: eq(schema.profiles.userId, user.id) }),
      db.query.dailyStreak.findFirst({ where: eq(schema.dailyStreak.userId, user.id) }),
      db.select({
        total: sql`SUM(${schema.userProgress.totalPoints})`,
        wps: sql`SUM(${schema.userProgress.totalWarriorPoints})`
      }).from(schema.userProgress).where(eq(schema.userProgress.userId, user.id)),
      db.query.leaderboard.findFirst({ where: eq(schema.leaderboard.userId, user.id) }),
      db.select().from(schema.payments)
        .where(and(eq(schema.payments.userId, user.id), eq(schema.payments.status, "success"))),
      db.select({ count: count() })
        .from(schema.generatedBattles).where(eq(schema.generatedBattles.userId, user.id)),
    ]);

    const streak = streakRow || { currentStreak: 0, maxStreak: 0 };

    // dbUser is already available from requireUser (same object)
    let dbUser = user;
    dbUser = await checkAndRefillDailyCredits(dbUser);

    let totalPurchasedGenerations = 0;
    let activePlanFromPayments = "Free";

    paymentsList.forEach((p) => {
      const pid = p.planId.toLowerCase();
      if (pid.includes("advanced") || pid.includes("6")) {
        totalPurchasedGenerations += 6;
        activePlanFromPayments = "Advanced";
      } else if (pid.includes("pro") || pid.includes("4")) {
        totalPurchasedGenerations += 4;
        activePlanFromPayments = "Pro";
      } else if (pid.includes("basic") || pid.includes("2")) {
        totalPurchasedGenerations += 2;
        activePlanFromPayments = "Basic";
      }
    });

    const generatedCount = generatedCountRes[0]?.count || 0;

    // Admin users always have unlimited quota
    const isAdmin = dbUser?.role === "admin";

    // Use users.battleQuota as the source of truth for remaining quota
    // This is decremented directly when a battle is generated
    let remainingQuota;
    if (isAdmin) {
      remainingQuota = 999999;
    } else if (dbUser?.battleQuota !== undefined && dbUser?.battleQuota !== null) {
      remainingQuota = Math.max(0, dbUser.battleQuota);
    } else {
      remainingQuota = Math.max(0, totalPurchasedGenerations - generatedCount);
    }

    const isSubscribed = await isSubscriptionActive(dbUser);
    const creditPoints = dbUser?.creditPoints ?? 50;

    // Use users.currentPlan if available and active, otherwise Free
    let activePlan;
    if (isAdmin) {
      activePlan = "Admin";
    } else if (isSubscribed) {
      activePlan = dbUser.currentPlan;
    } else {
      activePlan = "Free";
    }

    const pointsVal = Number(points[0]?.total || 0);
    const wpsFromLeaderboard = Number(lbEntry?.warriorPoints || 0);
    const wpsFromProgress = Number(points[0]?.wps || 0);
    const wpsVal = lbEntry ? wpsFromLeaderboard : wpsFromProgress;

    // Compute live streak: if last completion was > 24h ago, streak has expired → show 0
    const streakLastCompleted = streak.lastCompletedAt ? new Date(streak.lastCompletedAt) : null;
    const nowMs = Date.now();
    const streakExpired = streakLastCompleted
      ? (nowMs - streakLastCompleted.getTime()) > 24 * 60 * 60 * 1000
      : true;
    const liveStreak = streakExpired ? 0 : streak.currentStreak;

    return {
      userId: user.id,
      clerkId: user.clerkId,
      username: profile?.username || "Warrior",
      displayName: profile?.displayName || "Warrior",
      avatarUrl: profile?.avatarUrl || "",
      dailyStreak: liveStreak,
      maxStreak: streak.maxStreak,
      points: pointsVal,
      warriorPoints: wpsVal,
      totalPurchasedGenerations,
      generatedCount,
      remainingQuota,
      activePlan,
      creditPoints,
      isSubscribed,
      planExpiryDate: dbUser?.planExpiryDate ? new Date(dbUser.planExpiryDate).toISOString() : null,
    };
  } catch (error) {
    throw error;
  }
}

// Get levels / progress for a category
export async function getCategoryLevelsState(categoryId) {
  const user = await requireUser();

  // Fetch levels and user progress in parallel
  const [allLevels, progressRow] = await Promise.all([
    db.select().from(schema.levels)
      .where(eq(schema.levels.categoryId, categoryId))
      .orderBy(schema.levels.levelNumber),
    db.query.userProgress.findFirst({
      where: and(eq(schema.userProgress.userId, user.id), eq(schema.userProgress.categoryId, categoryId)),
    }),
  ]);

  const progress = progressRow || { currentLevelNumber: 1 };

  return {
    levels: allLevels.map((lvl) => {
      const isCompleted = lvl.levelNumber < progress.currentLevelNumber;
      const isCurrent = lvl.levelNumber === progress.currentLevelNumber;
      const isLocked = lvl.levelNumber > progress.currentLevelNumber;
      return {
        ...lvl,
        isCompleted,
        isCurrent,
        isLocked,
      };
    }),
    currentLevelNumber: progress.currentLevelNumber,
  };
}

function normalizeQuestionKey(questionLike) {
  let actualQuestion = questionLike;
  // Handle nested row from join { question: battleQuestions, levelNumber: number }
  if (actualQuestion && 'question' in actualQuestion) {
    actualQuestion = actualQuestion.question;
  }
  const text = actualQuestion?.questionData?.question;
  if (typeof text === "string" && text.trim()) {
    // Strip any "In [Category] Level X," prefixes to normalize duplicate question texts
    return text.trim().toLowerCase().replace(/in.*? level \d+.*?what is/i, "what is").replace(/\s+/g, " ");
  }
  return String(actualQuestion?.id || "");
}

function rotateCategoryQuestions(categoryQuestionJoinRows, levelNumber, questionCount) {
  if (!categoryQuestionJoinRows.length || questionCount <= 0) return [];

  const uniqueQuestions = [];
  const seenQuestions = new Set();

  for (const row of categoryQuestionJoinRows) {
    const actualQuestion = row.question;
    const questionKey = normalizeQuestionKey(row);
    if (!seenQuestions.has(questionKey)) {
      seenQuestions.add(questionKey);
      uniqueQuestions.push(actualQuestion);
    }
  }

  if (uniqueQuestions.length <= questionCount) {
    return uniqueQuestions.slice(0, questionCount);
  }

  const selectedQuestions = [];
  const startIndex = ((levelNumber - 1) * questionCount) % uniqueQuestions.length;

  for (let index = 0; index < questionCount; index += 1) {
    selectedQuestions.push(uniqueQuestions[(startIndex + index) % uniqueQuestions.length]);
  }

  return selectedQuestions;
}

// Fetch a single level and its battle details / questions
export async function getLevelDetails(levelId) {
  const user = await requireUser();

  // Deduct 5 credit points for starting/retrying a solo battle (unlimited if subscribed)
  const creditResult = await deductBattleCredits(user.id, CREDIT_COSTS.SOLO_BATTLE, "Solo Battle");
  if (!creditResult.success && creditResult.redirectToPayment) {
    return {
      redirectToPayment: true,
      message: creditResult.message,
    };
  }

  const lvl = await db.query.levels.findFirst({
    where: eq(schema.levels.id, levelId),
  });
  if (!lvl) throw new Error("Level not found");

  const category = await db.query.categories.findFirst({
    where: eq(schema.categories.id, lvl.categoryId),
  });
  if (!category) throw new Error("Category not found");

  const battles = await db.select()
    .from(schema.soloBattles)
    .where(eq(schema.soloBattles.levelId, lvl.id))
    .orderBy(desc(schema.soloBattles.updatedAt), desc(schema.soloBattles.createdAt))
    .limit(1);
  const battle = battles[0];
  if (!battle) throw new Error("Solo battle details not configured for this level");

  let fullQuestions = [];

  try {
    const questionCount = 3;

    const allSoloBattlesInCategory = await db
      .select({
        soloBattleId: schema.soloBattles.id,
      })
      .from(schema.levels)
      .innerJoin(schema.soloBattles, eq(schema.soloBattles.levelId, schema.levels.id))
      .where(eq(schema.levels.categoryId, category.id));

    const categoryBattleIds = allSoloBattlesInCategory.map((b) => b.soloBattleId);

    let selectedQuestions = [];

    if (categoryBattleIds.length > 0) {
      const categoryQuestionsJoin = await db
        .select({
          question: schema.battleQuestions,
          levelNumber: schema.levels.levelNumber,
        })
        .from(schema.battleQuestions)
        .innerJoin(schema.soloBattles, eq(schema.battleQuestions.soloBattleId, schema.soloBattles.id))
        .innerJoin(schema.levels, eq(schema.soloBattles.levelId, schema.levels.id))
        .where(eq(schema.levels.categoryId, category.id))
        .orderBy(schema.levels.levelNumber, schema.battleQuestions.createdAt);

      const currentBattleQuestions = categoryQuestionsJoin.filter(
        (row) => row.question.soloBattleId === battle.id
      );

      if (currentBattleQuestions.length >= questionCount) {
        selectedQuestions = rotateCategoryQuestions(currentBattleQuestions, lvl.levelNumber, questionCount);
      }

      if (selectedQuestions.length === 0 && categoryQuestionsJoin.length > 0) {
        selectedQuestions = rotateCategoryQuestions(categoryQuestionsJoin, lvl.levelNumber, questionCount);
      }
    }

    if (selectedQuestions.length === 0) {
      const directQuestions = await db
        .select()
        .from(schema.battleQuestions)
        .where(eq(schema.battleQuestions.soloBattleId, battle.id))
        .orderBy(schema.battleQuestions.createdAt)
        .limit(questionCount);

      selectedQuestions = directQuestions;
    }

    if (selectedQuestions.length === 0) {
      const anyQuestions = await db
        .select()
        .from(schema.battleQuestions)
        .where(eq(schema.battleQuestions.soloBattleId, battle.id))
        .limit(questionCount);

      if (anyQuestions.length === 0) {
        const categoryWideQuestions = await db
          .select()
          .from(schema.battleQuestions)
          .limit(50);

        const startIdx = ((lvl.levelNumber - 1) * questionCount) % Math.max(1, categoryWideQuestions.length);
        for (let i = 0; i < questionCount && categoryWideQuestions.length > 0; i++) {
          selectedQuestions.push(categoryWideQuestions[(startIdx + i) % categoryWideQuestions.length]);
        }
      } else {
        selectedQuestions = anyQuestions;
      }
    }

    if (selectedQuestions.length > 0) {
      const questionIds = selectedQuestions.map((q) => q.id || q.question?.id).filter(Boolean);

      let correctAnswersMap = new Map();
      if (questionIds.length > 0) {
        const correctAnswersRows = await db
          .select()
          .from(schema.battleAnswers)
          .where(
            and(
              inArray(schema.battleAnswers.questionId, questionIds),
              eq(schema.battleAnswers.isCorrect, true)
            )
          );
        for (const row of correctAnswersRows) {
          correctAnswersMap.set(row.questionId, row.answerText);
        }
      }

      for (const qLike of selectedQuestions) {
        const actualQuestion = qLike?.question ? qLike.question : qLike;
        const qId = actualQuestion.id;
        const qData = actualQuestion.questionData || {};
        const correctAns =
          qData.correctAnswer ||
          correctAnswersMap.get(qId) ||
          (Array.isArray(qData.options) && qData.options.length > 0 ? qData.options[0] : "");

        fullQuestions.push({
          id: qId,
          type: actualQuestion.questionType || "MCQ",
          question: qData.question || "",
          options: Array.isArray(qData.options) ? qData.options : [],
          hint: qData.hint || "",
          explanation: qData.explanation || "",
          correctAnswer: correctAns,
          points: actualQuestion.points || 10,
          difficulty: actualQuestion.difficulty || getDifficulty(lvl.levelNumber),
        });
      }
    }
  } catch (err) {
  }

  if (fullQuestions.length === 0) {
    const dynamicQuestions = generateQuestionsForLevel(category.slug, lvl.levelNumber);
    fullQuestions = dynamicQuestions.map((q, index) => ({
      id: `dynamic-${category.slug}-${lvl.levelNumber}-${index}`,
      type: "MCQ",
      question: q.question,
      options: q.options,
      hint: q.hint,
      explanation: q.explanation,
      correctAnswer: q.correctAnswer,
      points: 10,
      difficulty: getDifficulty(lvl.levelNumber),
    }));
  }

  return {
    levelNumber: lvl.levelNumber,
    title: lvl.title,
    xpReward: lvl.xpReward,
    timeLimitSeconds: battle.timeLimitSeconds,
    description: battle.description,
    questions: fullQuestions,
  };
}

// Complete solo level action
export async function completeLevel(levelId, categoryId, stats = {}) {
  const user = await requireUser();
  const { score, timeSpent, outcome, correctAnswers, totalQuestions } = stats;

  const lvl = await db.query.levels.findFirst({
    where: eq(schema.levels.id, levelId),
  });
  if (!lvl) throw new Error("Level not found");

  const maxPoints = lvl.xpReward || 5;
  const totalQ = typeof totalQuestions === "number" && totalQuestions > 0 ? totalQuestions : 3;
  const correctQ = typeof correctAnswers === "number" ? correctAnswers : (typeof score === "number" ? Math.round((score / maxPoints) * totalQ) : totalQ);

  // Only award points if ALL answers are correct (perfect score)
  const isPerfect = correctQ === totalQ;
  const pointsGained = isPerfect ? maxPoints : 0;
  const finalOutcome = isPerfect ? "win" : "loss";

  // 1. Log attempt
  const [att] = await db.insert(schema.battleAttempts).values({
    userId: user.id,
    battleId: levelId,
    attemptType: "solo",
    pointsGained,
    outcome: finalOutcome,
    status: "completed",
  }).returning();

  // 2. Log results
  await db.insert(schema.battleResults).values({
    attemptId: att.id,
    userId: user.id,
    score: pointsGained,
    timeSpentSeconds: timeSpent || 60,
    xpGained: pointsGained,
    wpsGained: 0,
    outcome: finalOutcome,
  });

  // 3. Update Progress — only advance level number if ALL answers correct
  const progress = await db.query.userProgress.findFirst({
    where: and(eq(schema.userProgress.userId, user.id), eq(schema.userProgress.categoryId, categoryId)),
  });

  if (!progress) {
    await db.insert(schema.userProgress).values({
      userId: user.id,
      categoryId,
      currentLevelNumber: isPerfect ? lvl.levelNumber + 1 : lvl.levelNumber,
      totalPoints: pointsGained,
      totalWarriorPoints: 0,
    });
  } else {
    // Only advance if perfect AND this is the user's current level (no skipping)
    const nextLvlNum = (isPerfect && lvl.levelNumber === progress.currentLevelNumber)
      ? progress.currentLevelNumber + 1
      : progress.currentLevelNumber;

    await db.update(schema.userProgress).set({
      currentLevelNumber: nextLvlNum,
      totalPoints: progress.totalPoints + pointsGained,
      updatedAt: new Date(),
    }).where(eq(schema.userProgress.id, progress.id));
  }

  // 4. Record points history
  if (pointsGained > 0) {
    await db.insert(schema.pointsHistory).values({
      userId: user.id,
      amount: pointsGained,
      source: "solo_battle",
      referenceId: levelId,
    });
  }

  // 5. Update Streak
  const streak = await db.query.dailyStreak.findFirst({
    where: eq(schema.dailyStreak.userId, user.id),
  });

  const now = new Date();

  if (!streak) {
    // First time: start streak at 1
    await db.insert(schema.dailyStreak).values({
      userId: user.id,
      currentStreak: 1,
      maxStreak: 1,
      lastCompletedAt: now,
    });
  } else {
    const lastCompleted = streak.lastCompletedAt ? new Date(streak.lastCompletedAt) : null;
    let newStreak = streak.currentStreak;

    if (!lastCompleted) {
      // No last completion recorded, start fresh
      newStreak = 1;
    } else {
      const diffMs = now.getTime() - lastCompleted.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);

      if (diffHours < 24) {
        // Already completed a battle today — streak stays the same (no double-increment)
        // Do not update lastCompletedAt so the 24h window stays anchored to the first completion
        await db.update(schema.dailyStreak).set({
          currentStreak: newStreak,
          maxStreak: Math.max(streak.maxStreak, newStreak),
          updatedAt: now,
        }).where(eq(schema.dailyStreak.id, streak.id));
        return { success: true, pointsGained };
      } else if (diffHours < 48) {
        // Completed within the next 24-48h window — consecutive day, increment streak
        newStreak = streak.currentStreak + 1;
      } else {
        // More than 48h gap — missed a day, streak resets
        newStreak = 1;
      }
    }

    await db.update(schema.dailyStreak).set({
      currentStreak: newStreak,
      maxStreak: Math.max(streak.maxStreak, newStreak),
      lastCompletedAt: now,
      updatedAt: now,
    }).where(eq(schema.dailyStreak.id, streak.id));
  }

  return { success: true, pointsGained };
}

// Fetch all categories for user page header
export async function getDashboardCategories() {
  await requireUser();
  return db.select().from(schema.categories).where(eq(schema.categories.isActive, true));
}

// User Profile Actions & Settings
export async function updateUsernameAction(username) {
  const user = await requireUser();
  await db.update(schema.profiles).set({
    username,
    updatedAt: new Date(),
  }).where(eq(schema.profiles.userId, user.id));
  return { success: true };
}

// Friends Search and Requests Action
export async function searchFriendsAction(email) {
  await requireUser();
  const res = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(5);
  return res.map((u) => ({ id: u.id, email: u.email }));
}

export async function sendFriendRequestAction(receiverId) {
  const user = await requireUser();
  if (user.id === receiverId) throw new Error("Cannot add yourself");
  
  await db.insert(schema.friendRequests).values({
    senderId: user.id,
    receiverId,
    status: "pending",
  });
  
  return { success: true };
}

export async function handleFriendRequest(reqId, status) {
  const user = await requireUser();
  
  const req = await db.query.friendRequests.findFirst({
    where: eq(schema.friendRequests.id, reqId),
  });
  if (!req) throw new Error("Request not found");

  if (status === "accept") {
    await db.update(schema.friendRequests).set({ status: "accepted" }).where(eq(schema.friendRequests.id, reqId));
    await db.insert(schema.friends).values({ userId: req.senderId, friendId: req.receiverId });
    await db.insert(schema.friends).values({ userId: req.receiverId, friendId: req.senderId });
  } else {
    await db.delete(schema.friendRequests).where(eq(schema.friendRequests.id, reqId));
  }

  return { success: true };
}

export async function getFriendsList() {
  const user = await requireUser();

  const userFriends = await db.select().from(schema.friends)
    .where(eq(schema.friends.userId, user.id));

  const list = [];
  for (const f of userFriends) {
    const friendUser = await db.query.users.findFirst({
      where: eq(schema.users.id, f.friendId),
    });
    const friendProfile = await db.query.profiles.findFirst({
      where: eq(schema.profiles.userId, f.friendId),
    });
    if (friendUser) {
      list.push({
        id: friendUser.id,
        email: friendUser.email,
        username: friendProfile?.username || "Warrior",
        displayName: friendProfile?.displayName || "Warrior",
        avatarUrl: friendProfile?.avatarUrl || "",
        status: "online", // Default online status
      });
    }
  }

  const incomingReqs = await db.select().from(schema.friendRequests)
    .where(and(eq(schema.friendRequests.receiverId, user.id), eq(schema.friendRequests.status, "pending")));

  const reqsList = [];
  for (const r of incomingReqs) {
    const sender = await db.query.users.findFirst({
      where: eq(schema.users.id, r.senderId),
    });
    if (sender) reqsList.push({ id: r.id, email: sender.email });
  }

  return { friends: list, requests: reqsList };
}

export async function reportUserAction(friendId, reason) {
  const user = await requireUser();
  await db.insert(schema.reports).values({
    reporterId: user.id,
    reportedUserId: friendId,
    reason,
    itemType: "friend",
    status: "pending",
  });
  return { success: true };
}

// Notifications Settings API
export async function getNotificationPrefsAction() {
  try {
    const user = await requireUser();
    
    const dbUser = await db.query.users.findFirst({
      where: eq(schema.users.id, user.id)
    });
    
    return {
      emailNotifications: dbUser.emailNotifications,
      battleNotifications: dbUser.battleNotifications,
      friendNotifications: dbUser.friendNotifications,
      paymentNotifications: dbUser.paymentNotifications,
      marketingEmails: dbUser.marketingEmails,
    };
  } catch (error) {
    throw error;
  }
}

export async function updateNotificationPrefsAction(prefs) {
  const user = await requireUser();
  await db.update(schema.users).set({
    emailNotifications: prefs.emailNotifications,
    battleNotifications: prefs.battleNotifications,
    friendNotifications: prefs.friendNotifications,
    paymentNotifications: prefs.paymentNotifications,
    marketingEmails: prefs.marketingEmails,
  }).where(eq(schema.users.id, user.id));
  return { success: true };
}

export async function getUserFriendsAction() {
  try {
    const { userId } = await auth();
    if (!userId) return [];

    const user = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.clerkId, userId))
      .limit(1);

    if (user.length === 0) return [];
    const myId = user[0].id;

    // Fetch friends where I am userId or I am friendId
    const friendsRows1 = await db
      .select({
        friendId: schema.friends.friendId
      })
      .from(schema.friends)
      .where(eq(schema.friends.userId, myId));

    const friendsRows2 = await db
      .select({
        friendId: schema.friends.userId
      })
      .from(schema.friends)
      .where(eq(schema.friends.friendId, myId));

    const allFriendIds = [...new Set([
      ...friendsRows1.map(f => f.friendId),
      ...friendsRows2.map(f => f.friendId)
    ])];

    if (allFriendIds.length === 0) return [];

    const friendProfiles = await db
      .select({
        id: schema.profiles.userId,
        username: schema.profiles.username,
        avatarUrl: schema.profiles.avatarUrl,
      })
      .from(schema.profiles)
      .where(inArray(schema.profiles.userId, allFriendIds));

    return friendProfiles;
  } catch (err) {
    return [];
  }
}

export async function updateAvatarAction(avatarUrl) {
  try {
    const user = await requireUser();
    await db.update(schema.profiles)
      .set({ avatarUrl, updatedAt: new Date() })
      .where(eq(schema.profiles.userId, user.id));
    return { success: true };
  } catch (err) {
    throw new Error("Failed to update avatar");
  }
}

export async function deleteAccountAction() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) throw new Error("Unauthorized");

    const user = await db.query.users.findFirst({
      where: eq(schema.users.clerkId, clerkId),
    });

    if (user) {
      // Clear references that may not have cascade delete
      await db.update(schema.arenaBattles)
        .set({ winnerId: null })
        .where(eq(schema.arenaBattles.winnerId, user.id));

      await db.update(schema.arenaBattles)
        .set({ createdById: null })
        .where(eq(schema.arenaBattles.createdById, user.id));

      // Delete the user from database (cascades to user_progress, profiles, user_settings, etc.)
      await db.delete(schema.users).where(eq(schema.users.id, user.id));
    }

    // Delete user from Clerk
    try {
      const client = await clerkClient();
      await client.users.deleteUser(clerkId);
    } catch (clerkErr) {
      console.error("Clerk user deletion error:", clerkErr?.message || clerkErr);
    }

    return { success: true };
  } catch (error) {
    console.error("Error in deleteAccountAction:", error);
    throw new Error(error.message || "Failed to delete account");
  }
}

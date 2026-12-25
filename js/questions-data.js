/* RoboPad Tutor Portal — Verified PSLE Maths Question Bank
 * All 12 questions, answers, traps, and Quick Brain Checks were counter-checked by Python.
 * Wrapped under window.ZofTutor for zero-build GitHub Pages & offline compatibility.
 */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

  const TOPICS = [
    { id: "bar-models", label: "Bar Models (Before–After)", icon: "📊", wa1Ref: "WA1 Q9", desc: "Constant difference, equal-at-first, and give/buy bar models" },
    { id: "branching-fractions", label: "Branching & Fractions", icon: "🌿", wa1Ref: "WA1 Q8, Q10, Q15", desc: "Fraction of the remainder (Branching Tree) and unequal groups" },
    { id: "triangle-rectangle-area", label: "Triangle & Rectangle Area", icon: "📐", wa1Ref: "WA1 Q12, Q16", desc: "External heights, subtracting side segments, and half-of-rectangle checks" },
    { id: "package-optimisation", label: "Package Optimisation", icon: "🎟️", wa1Ref: "WA1 Q14", desc: "Testing all packages and checking overshoot savings" },
    { id: "comparison-models", label: "Multi-Day Comparison Models", icon: "🪜", wa1Ref: "WA1 Q17", desc: "Setting the smallest day as 1 unit (1u + constant)" },
    { id: "repeating-patterns", label: "Repeating Number Patterns", icon: "🔁", wa1Ref: "WA1 Q18", desc: "3-step cycle rule (divide by cycle length, multiply, add remainder)" }
  ];

/* Question bank — every answer and method counter-checked by verify_maths.py */
const QUESTIONS = [
{
  id:1, tier:1, topicId:"bar-models", topicLabel:"Bar Models (Before–After)", fun:false, title:"Equal-at-First Bar Model", link:"Drills WA1 Q9 — finishing the last 2 steps", skill:"Bar Model • Constant Difference",
  prompt:"Maya and Noah had an equal number of stickers at first. Maya gave away 24 stickers and Noah gave away 72 stickers. In the end, Maya had 4 times as many stickers as Noah. How many stickers did Maya have at first?",
  unit:"stickers", placeholder:"e.g. 88", answer:"88", accept:["88"],
  traps:{"48":"You found 3 units = 48 — great setup! Don't stop at the finish line: divide 48 by 3 to find 1 unit, then add back what was given away.",
         "16":"You correctly found 1 unit = 16! That is Noah's stickers at the end. Now add back the 72 stickers Noah gave away (or find 4u + 24 for Maya).",
         "64":"64 is 4 units — Maya's stickers at the end. Remember the question asks how many Maya had AT FIRST, so add back the 24 stickers she gave away."},
  hint1:"Spot the clue: they started EQUAL. Noah gave away more than Maya, so the extra amount Noah gave away creates the gap between 4 units and 1 unit.",
  hint2:"Setup: 4u − 1u = 3u = 72 − 24 = 48. Find 1u, then find Maya at first (4u + 24), or use the shortcut (1u + 72).",
  steps:["Difference in stickers given away = 72 − 24 = 48.","4 units − 1 unit = 3 units → 3 units = 48.","1 unit = 48 ÷ 3 = 16 (Noah's stickers at the end).","Maya at first = 4 × 16 + 24 = 64 + 24 = 88 stickers.","Check: Noah at first = 16 + 72 = 88 ✓ (they were equal)."],
  hack:"Since Maya and Noah had the exact same number at first, just calculate Noah at first: 1u + 72 = 16 + 72 = 88. One addition, no multiplying by 4!",
  check:"88 − 24 = 64 and 88 − 72 = 16. Is 64 = 4 × 16? Yes ✓ Both started with 88.",
  follow:{q:"Maya and Noah started with an equal number of stickers. If Maya had 84 stickers at first and gave away 24, how many stickers did Maya have left?",
    opts:[{t:"60 stickers",ok:true,why:"Yes! 84 − 24 = 60. Giving away means we subtract, and 'at first' means we add back."},{t:"108 stickers",ok:false,why:"That adds 24. Giving away makes the number smaller, so subtract: 84 − 24."},{t:"84 stickers",ok:false,why:"84 is what Maya had at first. After giving away 24, she has fewer."}]}
},
{
  id:2, tier:1, topicId:"branching-fractions", topicLabel:"Branching & Fractions", fun:true, story:"🧋 Captain Capybara's Bubble Tea Run", title:"Fraction of the Remainder", link:"Drills WA1 Q10 — Branching Method", skill:"Fractions • Branching",
  prompt:"Captain Capybara saved some pocket money for a bubble tea run. He spent 1/3 of his money on giant boba pearls. He then spent 3/5 of the remaining money on star-shaped sunglasses. He had $24 left for bubble tea. How much money did Captain Capybara spend altogether?",
  unit:"dollars", placeholder:"e.g. 66", answer:"$66", accept:["66"],
  traps:{"90":"Brilliant branching — $90 is Captain Capybara's TOTAL money at first! Read the last sentence carefully: it asks how much he SPENT altogether ($90 − $24).",
         "60":"$60 is the remaining money after buying the boba pearls. Keep climbing back up the branch to find the total at first, then subtract the $24 left.",
         "36":"$36 is the cost of the sunglasses alone. Add the boba pearls ($30) too, or take Total ($90) − Left ($24)."},
  hint1:"Spot the clue: 'of the REMAINING money' is the signal to draw a Branching Tree instead of adding 1/3 + 3/5.",
  hint2:"Setup: Remaining = 2/3 of total. Of the remaining, 3/5 was spent, so 2/5 of the remaining = $24. Work backwards: 1/5 → Remaining → Total → Total − $24.",
  steps:["After spending 1/3 on boba pearls, 2/3 of his total money remained.","Of the remaining, 3/5 was spent on sunglasses, so 2/5 of the remaining = $24.","1/5 of the remaining = $24 ÷ 2 = $12 → Remaining = 5 × $12 = $60.","2/3 of total = $60 → 1/3 of total = $30 → Total at first = 3 × $30 = $90.","Total spent altogether = $90 − $24 = $66."],
  hack:"Always circle the last question word: 'spent' vs 'at first'. Once you find the Total ($90), Total Spent is simply Total − Left = $90 − $24 = $66.",
  check:"Boba = $30, sunglasses = 3/5 × $60 = $36. Spent = $30 + $36 = $66, and $66 + $24 left = $90 ✓",
  follow:{q:"Why can't we simply add 1/3 + 3/5 to find the fraction of money Captain Capybara spent altogether?",
    opts:[{t:"Because 3/5 is a fraction of the remaining money, not of the total money",ok:true,why:"Exactly! 3/5 of the remaining is 3/5 × 2/3 = 2/5 of the total, so the fractions are of different amounts."},{t:"Because 1/3 and 3/5 have different denominators",ok:false,why:"Different denominators can be fixed with a common denominator. The real problem is that 3/5 is 'of the remaining'."},{t:"We can — 1/3 + 3/5 = 14/15 of his money was spent",ok:false,why:"Careful! 3/5 is of the remaining money. He actually spent 66/90 = 11/15 of his money."}]}
},
{
  id:3, tier:1, topicId:"triangle-rectangle-area", topicLabel:"Triangle & Rectangle Area", fun:false, title:"Shaded Triangle Base & External Height", link:"Drills WA1 Q12 — subtracting the side segment first", skill:"Area of Triangle • External Height",
  prompt:"ABCD is a rectangle measuring 20 cm by 12 cm (AB = 12 cm, AD = 20 cm). Point E lies on AD such that AE = 6 cm. Find the area of the shaded triangle BDE.",
  unit:"cm²", placeholder:"e.g. 84", answer:"84 cm²", accept:["84"],
  traps:{"120":"Watch out for the WA1 Q12 trap! 1/2 × 20 × 12 uses the whole rectangle length (20 cm), not the triangle's base DE. Subtract AE = 6 cm first.",
         "168":"You found base × height = 14 × 12 = 168 — don't forget to multiply by 1/2 for the area of a triangle!",
         "36":"Careful: 6 cm is AE (the unshaded part). The shaded triangle's base is DE = 20 − 6 = 14 cm."},
  hint1:"Good habit: before writing any formula, find the exact length of base DE and write it on the diagram.",
  hint2:"Setup: Base DE = 20 − 6 = 14 cm. The perpendicular height is AB = 12 cm. Area = 1/2 × Base × Height.",
  steps:["Base of shaded triangle BDE = DE = 20 cm − 6 cm = 14 cm.","Perpendicular height = AB = 12 cm.","Area of triangle BDE = 1/2 × 14 × 12 = 7 × 12 = 84 cm²."],
  hack:"Cancel 1/2 with an even number right away: 1/2 × 14 = 7, then 7 × 12 = 84 cm². No big multiplication needed!",
  check:"Unshaded triangle ABE = 1/2 × 6 × 12 = 36 cm². Shaded + unshaded = 84 + 36 = 120 = 1/2 × 20 × 12 ✓",
  follow:{q:"In the same rectangle, if AE were 8 cm instead of 6 cm, what would the base DE of triangle BDE be?",
    opts:[{t:"12 cm",ok:true,why:"Yes! DE = AD − AE = 20 − 8 = 12 cm. Always subtract the side segment first."},{t:"8 cm",ok:false,why:"8 cm is AE, the unshaded part. The base DE is the rest of AD: 20 − 8."},{t:"20 cm",ok:false,why:"20 cm is the whole side AD. Triangle BDE only uses the part from D to E."}]}
},
{
  id:4, tier:1, topicId:"package-optimisation", topicLabel:"Package Optimisation", fun:true, story:"🐧 Chaotic Penguin Waterpark", title:"Ticket Package Comparison", link:"Drills WA1 Q14 — checking ALL packages", skill:"Comparison • Best Value",
  prompt:"At the Chaotic Penguin Waterpark, 5 grown-up penguins and 4 baby penguins want to go down the slides. Tickets: Grown-up $16, Baby $8, Package A (1 Grown-up + 1 Baby) $21, Package B (2 Grown-ups + 1 Baby) $38. What is the least amount of money the penguins need to pay?",
  unit:"dollars", placeholder:"e.g. 100", answer:"$100", accept:["100"],
  traps:{"101":"Very close! 1 × Package B + 3 × Package A costs $101, which is great — try 4 × Package A + 1 Grown-up in the builder above to save $1 more!",
         "105":"$105 uses 2 × Package B first. Check the savings per package: Package A saves $3 on just 2 penguins, while Package B only saves $2 on 3 penguins!",
         "112":"$112 is buying every ticket separately with no package savings. Use the interactive builder above to test Package A and Package B."},
  hint1:"Compare savings first: Package A (1G + 1B = $24 separately) costs $21 → saves $3. Package B (2G + 1B = $40 separately) costs $38 → saves only $2.",
  hint2:"Setup: Pack as many of the higher-saving Package A as possible for 5 grown-ups and 4 babies, then add any leftover single tickets.",
  steps:["Option 1 (Pack Package A): 4 × Package A (4G + 4B) + 1 Grown-up = 4 × $21 + $16 = $84 + $16 = $100.","Option 2 (Mix): 1 × Package B (2G + 1B) + 3 × Package A (3G + 3B) = $38 + $63 = $101.","Option 3 (Pack Package B): 2 × Package B (4G + 2B) + 1 × Package A (1G + 1B) + 1 Baby = $76 + $21 + $8 = $105.","Option 4 (Separate): 5 × $16 + 4 × $8 = $80 + $32 = $112.","Least amount = $100."],
  hack:"Calculate the saving on each bundle BEFORE listing combos. Package A saves $3, while Package B saves only $2 — so pack Package A first!",
  check:"Builder check: 4 × Package A + 1 Grown-up gives 5 grown-ups and 4 babies for $100 — every other combination costs more.",
  follow:{q:"How much does each package save compared with buying the same tickets separately?",
    opts:[{t:"Package A saves $3 and Package B saves $2",ok:true,why:"Yes! Package A: ($16 + $8) − $21 = $3. Package B: ($32 + $8) − $38 = $2. So pack Package A first."},{t:"Package B saves more because it is a bigger package",ok:false,why:"Bigger doesn't always mean better value! Package B saves only ($32 + $8) − $38 = $2."},{t:"Package A saves $3 and Package B saves $4",ok:false,why:"Check Package B: separately 2 × $16 + $8 = $40, and $40 − $38 = $2, not $4."}]}
},
{
  id:5, tier:1, topicId:"branching-fractions", topicLabel:"Branching & Fractions", fun:false, title:"Fractions of Two Unequal Groups", link:"Drills WA1 Q15 — shading units & finishing", skill:"Fractions • Equal Units Model",
  prompt:"Box A has 3 times as many beads as Box B. 1/3 of the beads in Box A are blue. 1/2 of the beads in Box B are blue. What fraction of all the beads are blue? Give your answer in its simplest form.",
  unit:"simplest fraction", placeholder:"e.g. 3/8", answer:"3/8", accept:["3/8"],
  traps:{"5/6":"Careful — you cannot add 1/3 + 1/2 because Box A and Box B are different sizes! Use the clickable unit blocks above so every block is the same size.",
         "6/16":"Your value is spot on! Simplify the fraction by dividing the numerator and denominator by their common factor.",
         "9/24":"Your value is spot on! Simplify the fraction by dividing the numerator and denominator by 3.",
         "5/8":"Almost! Count again: blue in A = 2 units, blue in B = 1 unit, so 3 blue units out of 8 units altogether.",
         "3/6":"3/6 = 1/2 only counts Box A. The question asks about ALL the beads (Box A and Box B together = 8 units)."},
  hint1:"Choose a clean number of equal units for Box B so that 1/2 of Box B is a whole unit (2 units). Then Box A is 3 times as big (6 units).",
  hint2:"Setup: Box B = 2u (1/2 blue = 1u). Box A = 6u (1/3 blue = 2u). Now count Total Blue ÷ Total Beads!",
  steps:["Let Box B = 2 units (so 1/2 of Box B is a whole unit). Then Box A = 3 × 2 = 6 units.","Blue beads in Box A = 1/3 × 6 units = 2 units.","Blue beads in Box B = 1/2 × 2 units = 1 unit.","Total blue = 2 + 1 = 3 units. Total beads = 6 + 2 = 8 units.","Fraction of all beads that are blue = 3/8."],
  hack:"Click the blocks in the model to shade the blue units directly — once every box is cut into equal-sized units, it's just (shaded blocks) ÷ (all blocks).",
  check:"3/8 cannot be simplified further (3 is prime and does not divide 8), so 3/8 is the simplest form ✓",
  follow:{q:"If Box B = 2 units, how many units of Box B are blue?",
    opts:[{t:"1 unit",ok:true,why:"Yes! 1/2 × 2 units = 1 unit. Choosing 2 units for Box B makes half of it a whole unit."},{t:"2 units",ok:false,why:"2 units is the whole of Box B. Only half of Box B is blue."},{t:"1/2 unit",ok:false,why:"Half of 2 units is 1 whole unit: 1/2 × 2 = 1."}]}
},
{
  id:6, tier:1, topicId:"repeating-patterns", topicLabel:"Repeating Number Patterns", fun:true, story:"🦦 Sleepy Sentosa Otter's Snack Dance", title:"Repeating Pattern Sum", link:"Drills WA1 Q18 — 3-step cycle rule", skill:"Number Patterns • Division & Remainder",
  prompt:"A sleepy otter on Sentosa does a snack dance, eating this repeating number of fish crackers each beat: 3, 1, 0, 2, 1, 3, 1, 0, 2, 1, 3, 1, 0, 2, 1, ... How many fish crackers does the otter eat in the first 98 beats?",
  pattern:"3, 1, 0, 2, 1, 3, 1, 0, 2, 1, 3, 1, 0, 2, 1, ...",
  unit:"fish crackers", placeholder:"e.g. 137", answer:"137", accept:["137"],
  traps:{"133":"You nailed the 19 full groups (19 × 7 = 133)! Don't forget Step 3: add the remainder 3 numbers (3 + 1 + 0 = 4).",
         "136":"Watch out! Remainder 3 does NOT mean '+ 3'. It means add the FIRST 3 numbers of the cycle: 3 + 1 + 0 = 4.",
         "140":"140 is the sum of 20 full groups (100 numbers). Subtract the last 2 numbers of the 20th group (2 + 1 = 3) to get to 98 numbers!",
         "134":"Close! The remainder 3 numbers are 3, 1, 0 which sum to 4, not 1. 133 + 4 = 137."},
  hint1:"Box 1 repeating cycle first: how many numbers are in one cycle, and what do they add up to?",
  hint2:"Setup: 1 cycle = [3, 1, 0, 2, 1] → 5 numbers, sum = 7. Divide 98 ÷ 5 = 19 R 3. Multiply 19 × 7, then add the first 3 numbers of the cycle.",
  steps:["1 repeating cycle = (3, 1, 0, 2, 1) → 5 numbers.","Sum of 1 cycle = 3 + 1 + 0 + 2 + 1 = 7.","Number of full cycles: 98 ÷ 5 = 19 remainder 3.","Sum of 19 full cycles = 19 × 7 = 133.","Sum of the remainder 3 numbers (3 + 1 + 0) = 4. Total = 133 + 4 = 137."],
  hack:"Since 98 is just 2 short of 100 (which is 20 exact cycles = 20 × 7 = 140), you can also subtract the last 2 numbers of the 20th cycle (2 + 1 = 3): 140 − 3 = 137!",
  check:"19 × 5 = 95 beats, plus 3 remainder beats = 98 beats ✓  Sum = 133 + 4 = 137.",
  follow:{q:"In this pattern, 98 ÷ 5 = 19 remainder 3. What is the sum of the 3 remainder numbers?",
    opts:[{t:"4",ok:true,why:"Yes! The first 3 numbers of the cycle are 3, 1, 0 and 3 + 1 + 0 = 4."},{t:"3",ok:false,why:"The remainder tells you HOW MANY extra numbers there are, not their sum. Add the first 3 numbers: 3 + 1 + 0."},{t:"7",ok:false,why:"7 is the sum of a whole cycle of 5 numbers. Only the first 3 numbers of the cycle are left over."}]}
},
{
  id:7, tier:2, topicId:"bar-models", topicLabel:"Bar Models (Before–After)", fun:false, title:"Spanner: Give & Buy (Opposite Directions!)", link:"Twist on WA1 Q9 — don't blindly subtract!", skill:"PSLE Twist • Bar Model",
  prompt:"Chloe and Ryan had an equal number of marbles at first. Chloe gave away 18 marbles, while Ryan bought 27 more marbles. In the end, Ryan had 4 times as many marbles as Chloe. How many marbles did Chloe have at first?",
  unit:"marbles", placeholder:"e.g. 33", answer:"33", accept:["33"],
  traps:{"21":"Spanner caught you! You did 27 − 18 = 9, which only works if BOTH gave away. Here Chloe went DOWN by 18 and Ryan went UP by 27, so the gap is 18 + 27 = 45, and 45 ÷ 3 = 15... keep going!",
         "18":"Spanner caught you! When one gives away and the other buys, the gap is 18 + 27 = 45, not 27 − 18 = 9.",
         "15":"Awesome — 1u = 15 is Chloe's marbles at the end! Now add back the 18 marbles Chloe gave away to find how many she had at first.",
         "60":"60 is Ryan's marbles at the end (4u). Since Ryan bought 27, both started with 60 − 27 = 33 (or Chloe's 15 + 18 = 33)."},
  hint1:"Draw the 'Equal Start' dashed line! One bar shrinks by 18 and the other bar grows by 27. Do you add or subtract 18 and 27?",
  hint2:"Setup: Total gap between Ryan (4u) and Chloe (1u) at the end = 18 + 27 = 45. So 3u = 45 → find 1u, then add 18 for Chloe at first.",
  steps:["Since they started equal, Chloe (−18) and Ryan (+27) moved in opposite directions.","End difference = 18 + 27 = 45 marbles.","4 units − 1 unit = 3 units → 3 units = 45.","1 unit = 45 ÷ 3 = 15 (Chloe at the end).","Chloe at first = 15 + 18 = 33 marbles. (Check: Ryan at the end = 33 + 27 = 60 = 4 × 15 ✓)"],
  hack:"Same direction (both give away, or both buy) → SUBTRACT to find the gap. Opposite directions (one gives, one buys) → ADD to find the gap!",
  check:"Chloe at first = 33, Ryan at first = 33 ✓  End: Chloe 33 − 18 = 15, Ryan 33 + 27 = 60, and 60 = 4 × 15 ✓",
  follow:{q:"Two friends start with the same number of marbles. One gives away 10 marbles and the other buys 5 more. What is the difference between them now?",
    opts:[{t:"15 marbles",ok:true,why:"Yes! Opposite directions → ADD: 10 + 5 = 15."},{t:"5 marbles",ok:false,why:"10 − 5 = 5 would be right only if they moved in the SAME direction. One went down and one went up, so add."},{t:"10 marbles",ok:false,why:"The friend who bought 5 also moved away from the start, so the gap is 10 + 5 = 15."}]}
},
{
  id:8, tier:2, topicId:"branching-fractions", topicLabel:"Branching & Fractions", fun:true, story:"🐱‍🏍 Chef Mochi's Slime-Lab Shopping Spree", title:"Spanner: Branching With a Difference", link:"Twist on WA1 Q10 — given a difference, not the leftover", skill:"PSLE Twist • Branching",
  prompt:"Chef Mochi had some money for a slime-lab shopping spree. She spent 2/5 of her money on glitter slime. She then spent 1/3 of the remaining money on squishy paw toys. She spent $24 more on the glitter slime than on the squishy paws. How much money did Chef Mochi have at first?",
  unit:"dollars", placeholder:"e.g. 120", answer:"$120", accept:["120"],
  traps:{"60":"Careful: $24 is NOT the cost of the slime (2/5). It is the DIFFERENCE between the slime (2/5) and the paws (1/3 of 3/5 = 1/5)!",
         "48":"$48 is the cost of the glitter slime (2/5 of total). The question asks how much money Chef Mochi had AT FIRST (5/5).",
         "72":"$72 is the remaining money after buying the slime (3/5 of total). Multiply 1/5 ($24) by 5 to get the full total at first.",
         "24":"$24 is the cost of the squishy paws (1/5 of total). The total is 5 × $24."},
  hint1:"Turn the paws into a fraction of the TOTAL money first: 1/3 of the remaining (3/5) = 1/3 × 3/5 = ?",
  hint2:"Setup: Slime = 2/5 of total. Paws = 1/3 × 3/5 = 1/5 of total. Difference = 2/5 − 1/5 = 1/5 of total = $24.",
  steps:["Fraction spent on glitter slime = 2/5 of total → Remaining = 3/5 of total.","Fraction spent on squishy paws = 1/3 × 3/5 = 1/5 of total.","Difference between slime and paws = 2/5 − 1/5 = 1/5 of total.","1/5 of total = $24 → Total at first = 5 × $24 = $120."],
  hack:"Whenever a branching question gives you the DIFFERENCE or SUM of two items from different branches, convert both items into fractions of the TOTAL first — here 1/3 × 3/5 cancels cleanly to 1/5!",
  check:"Slime = 2/5 × $120 = $48. Remaining = $72. Paws = 1/3 × $72 = $24. Difference = $48 − $24 = $24 ✓",
  follow:{q:"What fraction of Chef Mochi's TOTAL money was spent on the squishy paws?",
    opts:[{t:"1/5",ok:true,why:"Yes! Remaining = 3/5, and 1/3 of 3/5 = 1/5 of the total."},{t:"1/3",ok:false,why:"1/3 is of the REMAINING money, not of the total. Multiply: 1/3 × 3/5 = 1/5."},{t:"1/15",ok:false,why:"Check: 1/3 of the remaining 3/5 = 3/15 = 1/5."}]}
},
{
  id:9, tier:2, topicId:"triangle-rectangle-area", topicLabel:"Triangle & Rectangle Area", fun:false, title:"Spanner: The Almost-Half Rectangle Trap", link:"Twist on WA1 Q16 — check before halving!", skill:"PSLE Twist • Composite Area",
  prompt:"PQRS is a rectangle 24 cm long and 10 cm broad, split into a top strip (height 4 cm) and a bottom strip (height 6 cm). The top shaded triangle spans the full 24 cm width, but the bottom shaded triangle stops 4 cm short of corner R (its base is 20 cm). Find the total UNSHADED area.",
  unit:"cm²", placeholder:"e.g. 132", answer:"132 cm²", accept:["132"],
  traps:{"120":"Spanner caught you! 1/2 × 24 × 10 = 120 cm² only works when EVERY shaded triangle spans the full width. Toggle 'Spot the 4 cm Gap' above!",
         "108":"108 cm² is the total SHADED area (48 + 60)! Re-read the last line: it asks for the UNSHADED area (240 − 108).",
         "240":"240 cm² is the whole rectangle. Subtract the shaded triangles to find the unshaded area."},
  hint1:"Check the half-of-a-rectangle rule carefully: does the bottom triangle touch both bottom corners? No — it leaves a 4 cm gap!",
  hint2:"Setup: Total rectangle = 24 × 10 = 240 cm². Top shaded = 1/2 × 24 × 4 = 48 cm². Bottom shaded = 1/2 × 20 × 6 = 60 cm². Unshaded = Total − Shaded.",
  steps:["Area of whole rectangle PQRS = 24 × 10 = 240 cm².","Top shaded triangle = 1/2 × 24 × 4 = 48 cm².","Bottom shaded triangle (base 20 cm) = 1/2 × 20 × 6 = 60 cm².","Total shaded area = 48 + 60 = 108 cm².","Total unshaded area = 240 − 108 = 132 cm²."],
  hack:"Adjustment Hack: If the bottom triangle reached the corner, the unshaded area would be half = 120 cm². Shrinking the shaded base by 4 cm gives an extra 1/2 × 4 × 6 = 12 cm² to the unshaded area → 120 + 12 = 132 cm²!",
  check:"Adjustment check: 120 + 1/2 × 4 × 6 = 120 + 12 = 132 cm² ✓ Same answer, two methods.",
  follow:{q:"When can we use the 'half-of-a-rectangle' shortcut to say the shaded area is half the rectangle?",
    opts:[{t:"Only when every shaded triangle spans the full width of its strip",ok:true,why:"Yes! Each triangle is then half of its strip, so all the shaded parts together are half the rectangle."},{t:"Always, for any shaded triangles inside a rectangle",ok:false,why:"Not always — in this question the bottom triangle leaves a 4 cm gap, so the shaded area is less than half."},{t:"Only when the rectangle is a square",ok:false,why:"The shape being a square doesn't matter. What matters is whether each triangle spans the full width of its strip."}]}
},
{
  id:10, tier:2, topicId:"package-optimisation", topicLabel:"Package Optimisation", fun:true, story:"🍰 Grand Cat Café Cupcake Showdown", title:"Spanner: Cheaper With a Spare Cupcake!", link:"Twist on WA1 Q14 — overshooting can beat the exact count", skill:"PSLE Twist • Optimisation",
  prompt:"At the Grand Cat Café Cupcake Showdown, 4 grown-up cats and 3 kittens each want a cupcake. Prices: Grown-up cupcake $18, Kitten cupcake $9, Package A (1 Grown-up + 1 Kitten cupcake) $25, Package B (2 Grown-up + 2 Kitten cupcakes) $40. What is the least amount of money the cats need to pay?",
  unit:"dollars", placeholder:"e.g. 80", answer:"$80", accept:["80"],
  traps:{"83":"Ooh, SO close! 1 × Package B + 1 × Package A + 1 Grown-up = $83 matches 4 grown-ups + 3 kittens exactly. Now try 2 × Package B in the builder — even with 1 spare kitten cupcake, what does it cost?",
         "93":"$93 (3 × Package A + 1 Grown-up) can be beaten! Package B saves a lot: ($36 + $18) − $40 = $14!",
         "99":"$99 is buying every cupcake separately. Try Package B ($40 for 2 Grown-up + 2 Kitten cupcakes) in the builder!",
         "96":"Check the prices again: Package B costs $40 here, so 2 × Package B = $80."},
  hint1:"Don't assume you must buy the EXACT number of cupcakes! Sometimes buying a big bundle with 1 spare cupcake costs less than buying singles.",
  hint2:"Setup: Compare 1 × Package B + 1 × Package A + 1 Grown-up ($40 + $25 + $18 = $83) against 2 × Package B (gives 4 Grown-up + 4 Kitten cupcakes, covering 4 + 3 with 1 spare kitten cupcake).",
  steps:["Exact combo A: 1 × Package B + 1 × Package A + 1 Grown-up = $40 + $25 + $18 = $83.","Exact combo B: 3 × Package A + 1 Grown-up = $75 + $18 = $93.","Overshoot combo: 2 × Package B (4 Grown-up + 4 Kitten cupcakes, 1 spare kitten cupcake) = 2 × $40 = $80.","Separate: 4 × $18 + 3 × $9 = $72 + $27 = $99.","Since $80 < $83, the least amount to pay is $80."],
  hack:"PSLE Golden Rule for bundle questions: ALWAYS test one extra bundle (even if it leaves a spare) whenever the bundle discount is huge! Here Package B saves $14.",
  check:"Builder check: 2 × Package B = $80 gives 4 grown-up and 4 kitten cupcakes — enough for all 4 grown-up cats and 3 kittens.",
  follow:{q:"Why is buying 2 × Package B allowed, even though it gives 4 kitten cupcakes when only 3 kittens need one?",
    opts:[{t:"You may buy more than needed if it makes the total cheaper",ok:true,why:"Yes! The spare kitten cupcake is fine — 2 × $40 = $80 is cheaper than the best exact combination, $83."},{t:"It is not allowed — you must buy exactly 4 grown-up and 3 kitten cupcakes",ok:false,why:"Nothing stops the cats buying an extra cupcake. If it costs less, it is allowed!"},{t:"Because the spare cupcake is free",ok:false,why:"The spare cupcake isn't free, but Package B is such good value that 2 × $40 = $80 still beats $83."}]}
},
{
  id:11, tier:2, topicId:"comparison-models", topicLabel:"Multi-Day Comparison Models", fun:false, title:"Spanner: Comparison Staircase With 'Fewer'", link:"Twist on WA1 Q17 — pick the smallest day as 1u!", skill:"PSLE Twist • Comparison Model",
  prompt:"Zofie read 190 pages of a book from Tuesday to Friday. On Wednesday, she read 6 fewer pages than on Tuesday. On Thursday, she read twice as many pages as on Wednesday. On Friday, she read 10 more pages than on Thursday. How many pages did she read on Tuesday?",
  unit:"pages", placeholder:"e.g. 35", answer:"35", accept:["35"],
  traps:{"29":"Smart move setting Wednesday = 1u = 29! Just don't stop there — the question asks for TUESDAY (1u + 6 = 29 + 6).",
         "34":"Watch the brackets! If Tue = 1u and Wed = 1u − 6, then Thu = 2 × (1u − 6) = 2u − 12 (not 2u − 6). Try 'View B: Set Wed = 1u' to avoid minus signs completely!",
         "58":"58 is Thursday (2u). The question asks for Tuesday: 1u + 6 = 35.",
         "68":"68 is Friday (2u + 10). The question asks for Tuesday: 1u + 6 = 35."},
  hint1:"Which day has the SMALLEST number of pages? Setting Wednesday = 1u avoids minus signs and bracket traps!",
  hint2:"Setup (Wed = 1u): Wed = 1u, Tue = 1u + 6, Thu = 2u, Fri = 2u + 10. Total: 6u + 16 = 190. Find 1u, then remember Tuesday = 1u + 6!",
  steps:["Let Wednesday (the smallest day) = 1 unit.","Tuesday = 1u + 6; Thursday = 2u; Friday = 2u + 10.","Total = 1u + (1u + 6) + 2u + (2u + 10) = 6u + 16 = 190.","6u = 190 − 16 = 174 → 1u = 174 ÷ 6 = 29 (Wednesday).","Tuesday = 29 + 6 = 35 pages. (Check: 35 + 29 + 58 + 68 = 190 ✓)"],
  hack:"Always set the SMALLEST quantity as 1u — every other bar becomes '+ something' with zero minus signs, cutting careless slips in half!",
  check:"Tue 35, Wed 35 − 6 = 29, Thu 2 × 29 = 58, Fri 58 + 10 = 68. Total = 35 + 29 + 58 + 68 = 190 ✓",
  follow:{q:"If we set Tuesday = 1u, which expression correctly shows Thursday?",
    opts:[{t:"2u − 12",ok:true,why:"Yes! Wednesday = 1u − 6, so Thursday = 2 × (1u − 6) = 2u − 12. Remember the brackets!"},{t:"2u − 6",ok:false,why:"The 'twice' multiplies everything in the brackets: 2 × (1u − 6) = 2u − 12."},{t:"2u + 6",ok:false,why:"Wednesday has FEWER pages than Tuesday, so Thursday must be 2 × (1u − 6) = 2u − 12."}]}
},
{
  id:12, tier:2, topicId:"repeating-patterns", topicLabel:"Repeating Number Patterns", fun:true, story:"🐉 Boba Dragon's Secret Chime", title:"Spanner: Non-Repeating Intro Numbers!", link:"Twist on WA1 Q18 — trim the intro first", skill:"PSLE Twist • Number Patterns",
  prompt:"Boba Dragon rings a secret chime that plays this number of notes: 5, 3, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, ... The first two chimes (5, 3) are a special intro and never repeat. How many notes does Boba Dragon play in the first 100 chimes?",
  pattern:"5, 3, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, ...",
  unit:"notes", placeholder:"e.g. 130", answer:"130", accept:["130"],
  traps:{"125":"Spanner caught you! 100 ÷ 4 = 25 × 5 = 125 ignores the two intro numbers (5, 3) at the front. Subtract those 2 positions first: 100 − 2 = 98!",
         "122":"You got the repeating part right (120 + 2 = 122)! Now add back the intro numbers (5 + 3 = 8) that you set aside at the start.",
         "128":"So close! You added the intro (8) and 24 full groups (120) = 128 — don't forget the remainder 2 numbers (2 + 0 = 2) from 98 ÷ 4 = 24 R 2."},
  hint1:"Look closely at the very first two numbers: do 5 and 3 EVER come back? Separate them from the repeating cycle!",
  hint2:"Setup: Intro = [5, 3] (2 numbers, sum = 8). Remaining numbers = 100 − 2 = 98. Repeating cycle = [2, 0, 2, 1] (4 numbers, sum = 5). Do 98 ÷ 4 = 24 R 2, then add Intro + Groups + Remainder.",
  steps:["Non-repeating intro = (5, 3) → 2 numbers, sum = 5 + 3 = 8.","Remaining repeating numbers = 100 − 2 = 98 numbers.","1 repeating cycle = (2, 0, 2, 1) → 4 numbers, sum = 2 + 0 + 2 + 1 = 5.","98 ÷ 4 = 24 remainder 2 → 24 × 5 = 120, plus the first 2 cycle numbers (2 + 0 = 2).","Total = 8 (intro) + 120 (groups) + 2 (remainder) = 130."],
  hack:"3-part checklist for sneaky PSLE patterns: (1) Cut off any non-repeating intro, (2) Divide the REST by the cycle length, (3) Add Intro + Full Groups + Remainder!",
  check:"Positions: 2 intro + 24 × 4 = 96 + 2 remainder = 100 chimes ✓  Sum = 8 + 120 + 2 = 130.",
  follow:{q:"In Boba Dragon's chime, how many of the first 100 chimes belong to the repeating part?",
    opts:[{t:"98 chimes",ok:true,why:"Yes! The 2 intro chimes (5, 3) never repeat, so 100 − 2 = 98 chimes repeat."},{t:"100 chimes",ok:false,why:"The first two chimes (5, 3) are the intro and never come back, so only 98 chimes are in the repeating part."},{t:"96 chimes",ok:false,why:"96 = 24 full cycles, but there are also 2 remainder chimes: 98 − 96 = 2. The repeating part has 98 chimes."}]}
}
];

const CHEERS = [
  "Brilliant, Zofie! You worked that out beautifully. 🌟",
  "Yes! That's exactly right — your thinking is getting sharper every question. 💪",
  "Wonderful work, Zofie! You spotted the key idea and finished all the way to the end. 🎉",
  "Fantastic! That's PSLE-level reasoning right there. I'm really proud of you! ⭐",
  "Spot on! You kept going and didn't stop before the finish line — superb! 🚀",
  "Amazing, Zofie! Clear, careful and correct. Keep shining! 🌈"
];
const GENTLE = [
  "Not quite yet — that's okay, every try teaches you something! Use the interactive diagram or unlock Hint 1 to spot the key clue.",
  "Good effort, Zofie! Take another look at the question and the diagram, then try once more. You can do this!",
  "Nearly there! Check what the question is really asking, and use a hint if you need one. I believe in you!"
];
const BRAIN_CHEERS = [
  "🧠 Brain Check passed! You really understand the idea, not just the answer.",
  "🧠 Brilliant reasoning! That shows deep understanding, Zofie.",
  "🧠 Yes! You explained the concept perfectly in your head. Superb!"
];
const MILESTONES = {
  3:"🏅 3 mastered! A quarter of the way — wonderful start, Zofie!",
  6:"🏅 6 mastered! Halfway there — amazing progress, Zofie!",
  9:"🏅 9 mastered! You're so close to the finish — keep going, superstar!",
  12:"🏆 ALL 12 MASTERED! Zofie, you are incredible — your hard work is really paying off!"
};
const ENCOURAGEMENTS = [
  "Remember, Zofie: mistakes are proof that you are trying. Every question you fix makes you stronger. 💖",
  "Take your time, draw your model, and finish every step. You are capable of amazing things! ✨",
  "You already have great habits — boxing keywords, neat working and careful models. Let's build on them! 🌱"
];


  const CHEATSHEETS = [
    { id: "cs-1", q: "Q8", group: "quick-wins", groupLabel: "Quick Wins", title: "Sugar Fractions (Mixed to Improper)", topicId: "branching-fractions", file: "assets/infographics/01-Q8-sugar-fractions.png", takeaway: "Convert 1 1/2 to 3/2, multiply by 1/3, and remember to add Mrs Tan's share back!" },
    { id: "cs-2", q: "Q9", group: "quick-wins", groupLabel: "Quick Wins", title: "Stickers Equal-at-First Bar Model", topicId: "bar-models", file: "assets/infographics/02-Q9-stickers-bar-model.png", takeaway: "Once you find 3u = 48, finish the last 2 steps: 1u = 16, then 16 + 76 = 92." },
    { id: "cs-3", q: "Q15", group: "quick-wins", groupLabel: "Quick Wins", title: "Unequal Boxes Fraction Model", topicId: "branching-fractions", file: "assets/infographics/06-Q15-boxes-fraction-model.png", takeaway: "Shade 1u in Box A + 1u in Box B = 2u out of 6u = 1/3." },
    { id: "cs-4", q: "Q12", group: "checking-fixes", groupLabel: "Checking Fixes", title: "Triangle Base Subtraction Fix", topicId: "triangle-rectangle-area", file: "assets/infographics/04-Q12-triangle-base-fix.png", takeaway: "Write DE = 19 − 5 = 14 cm directly on the diagram before using 1/2 × base × height." },
    { id: "cs-5", q: "Q14", group: "checking-fixes", groupLabel: "Checking Fixes", title: "Compare ALL Ticket Packages", topicId: "package-optimisation", file: "assets/infographics/05-Q14-ticket-packages.png", takeaway: "Always test both Package A ($75) and Package B ($77) — never stop after the first one!" },
    { id: "cs-6", q: "Q10", group: "power-hacks", groupLabel: "PSLE Power Hacks", title: "The Branching Method", topicId: "branching-fractions", file: "assets/infographics/03-Q10-branching-method.png", takeaway: "Spot 'of the remaining' → draw a Branching Tree and climb backwards from what's left." },
    { id: "cs-7", q: "Q16", group: "power-hacks", groupLabel: "PSLE Power Hacks", title: "Half-of-a-Rectangle Triangle Hack", topicId: "triangle-rectangle-area", file: "assets/infographics/07-Q16-half-rectangle-hack.png", takeaway: "When triangles span the full width and full strip height, shaded = unshaded = 1/2 × L × B." },
    { id: "cs-8", q: "Q17", group: "power-hacks", groupLabel: "PSLE Power Hacks", title: "1u + Constant Comparison Staircase", topicId: "comparison-models", file: "assets/infographics/08-Q17-comparison-staircase.png", takeaway: "Set the smallest day as 1u, sum all units + extras = 200, then subtract extras first." },
    { id: "cs-9", q: "Q18", group: "power-hacks", groupLabel: "PSLE Power Hacks", title: "3-Step Repeating Pattern Rule", topicId: "repeating-patterns", file: "assets/infographics/09-Q18-repeating-pattern-rule.png", takeaway: "Box the cycle (6 numbers, sum = 8) → 100 ÷ 6 = 16 R 4 → 16 × 8 + first 4 = 132." }
  ];

  root.ZofTutor.TOPICS = TOPICS;
  root.ZofTutor.QUESTIONS = QUESTIONS;
  root.ZofTutor.CHEATSHEETS = CHEATSHEETS;
  root.ZofTutor.CHEERS = CHEERS;
  root.ZofTutor.GENTLE = GENTLE;
  root.ZofTutor.BRAIN_CHEERS = BRAIN_CHEERS;
  root.ZofTutor.MILESTONES = MILESTONES;
  root.ZofTutor.ENCOURAGEMENTS = ENCOURAGEMENTS;
})(window);

Start with Tic Tac Toe, then Sudoku, then work up through the levels in section 4. This doc gives you a repeatable method (section 2), one fully worked example (section 3), the problem ladder with real question statements (sections 4 to 7), and a one page sheet to reread before an interview (section 10).

## 1. Start here: what changes when you move from DSA to LLD

In a DSA round there is usually one best answer and you are graded on correctness and complexity. In an LLD round there are many valid answers, and you are graded on how your code is **organized** and how it **survives change**. The interviewer will almost always say "now add X" halfway through, and what they watch is whether X needs one new class or a rewrite of five.

|  | DSA round | LLD round |
| --- | --- | --- |
| Goal | Find the right algorithm | Model a small real system as classes |
| Judged on | Correct output, time and space | Class structure, readability, extensibility |
| Output | One function | Several classes, interfaces, one working flow |
| Typical start | Read the problem, pick a data structure | Ask questions, list requirements, name entities |
| Mid-round twist | Tighter constraints | A new feature you must add without breaking old code |
| Time | 30 to 45 min | 45 to 60 min |

**What an interviewer actually scores**

1. You **clarified requirements** before touching code, instead of guessing.
2. Each class has **one clear job**, and the names say what it is.
3. Relationships make sense: what **has** what, what **is** what, who calls whom.
4. A new requirement lands as a **new class**, not as another `if/else` in an old one.
5. The **main flow runs**: a small `main` or test that actually plays out a scenario.
6. You noticed **edge cases** (invalid input, empty state, two threads at once).
7. You **explained your choices** out loud, including what you left out on purpose.

Notice that none of those is "used a design pattern". Patterns are a tool you reach for when you feel a specific pain, which is exactly how the patterns guide teaches them.

### Why Tic Tac Toe comes before Sudoku

Sudoku is a fine LLD question, but it is a bad **first** one. When you hear "Sudoku" you will want to spend 40 minutes on the backtracking solver, which is DSA you already know how to do, and skip the part you are here to practice. As an LLD problem, the solver is one small box in the design (a swappable `SolverStrategy`). The real questions are how you model the board, validate a move, track history for undo, and support different grid sizes.

So the order is: **Tic Tac Toe first** (same grid shape, tiny rules, lets you learn the method on something you can hold in your head), then **Sudoku second**, where you reuse the Board idea and add validation, undo and the solver. Both are in the Level 1 bank below.

## 2. The 7 step approach for any LLD problem

This is the part DSA never taught you. Follow the steps in order, every time, until it becomes automatic. The time column assumes a 45 minute round.

| Step | What you do | Minutes |
| --- | --- | --- |
| 1. Clarify | Ask questions, write the requirements down, fix the scope | 5 |
| 2. Find entities | Pull the nouns out of the requirements, those become classes | 3 |
| 3. Relationships | Decide who has what, who is what, who calls whom | 5 |
| 4. Main flow | Write the public methods the outside world will call | 5 |
| 5. Spot the change | Ask where new requirements will hurt, use a pattern only there | 4 |
| 6. Code the core | Enums and interfaces first, then classes, then a `main` that runs a scenario | 15 |
| 7. Extend and stress | Add the follow-up feature live, handle edge cases, mention concurrency | 8 |

### Step 1. Clarify (do not skip this, it is half your score)

Spend the first five minutes asking questions and writing the answers as a short bullet list on the board or in comments. If you start coding in minute one, you will design the wrong thing confidently.

Questions that work on almost any problem:

- **Who uses it?** One player, two, many users? An admin as well?
- **What are the core actions?** List the 3 to 5 things the system must do. Everything else is out of scope.
- **What can vary?** Different sizes, types, rules, payment methods? (This tells you where interfaces will go.)
- **What are the failure cases?** Invalid input, full, empty, duplicate, expired?
- **Is concurrency expected?** Say "I will assume single thread first and mention thread safety after", unless they say otherwise.
- **Is there a UI or storage?** Almost always the answer is: no UI, in-memory only, just the classes.

Then say the scope back: "So I am building X and Y, and not Z. Right?"

### Step 2. Find the entities

Write the requirements as sentences, then **underline the nouns**. Each noun is a candidate class. Throw away the ones that are only a property of another noun (a player's *name* is a field, not a class).

> A **game** is played on a **board** by two **players**. Each player has a **symbol**. A player makes a **move** by choosing a **cell**.

Candidates: `Game`, `Board`, `Player`, `Symbol` (an enum, since it is a fixed set), `Move`, `Cell`. Now the **verbs** become methods: *makes a move* is `Board.place(...)`, *checks winner* is a method too. This one trick gets you a reasonable first class list for nearly any problem.

### Step 3. Decide the relationships

For each pair of classes, ask one question:

| Question | Relationship | In code |
| --- | --- | --- |
| Does A own or contain B? | has-a (composition) | B is a field in A |
| Is A a kind of B? | is-a (inheritance) | `A extends B`, or `A implements B` |
| Does A only use B briefly? | uses | B is a method parameter |

Also note the **count**: a `Board` has many `Cell`s, a `Game` has exactly two `Player`s. Draw it as boxes and arrows. Keep it rough, it only needs to be clear enough that you can explain it.

### Step 4. Write the main flow first

Before any internals, write the small set of methods the outside world calls. This is your design's front door, and it forces you to decide who is in charge.

```java
Game game = new Game(player1, player2);
game.makeMove(player1, 0, 0);   // returns result: OK, INVALID, WIN, DRAW
game.getStatus();
```

One class (usually named after the whole system: `Game`, `ParkingLot`, `Library`) acts as the **coordinator**. It holds the entities and delegates. It must not contain all the logic itself, or you have built a God class.

### Step 5. Spot where change will hurt

Look at your list from step 1 under "what can vary". For each item ask: **if the interviewer says "now add another one", what do I edit?** If the answer is "an `if/else` inside an existing class", put an interface there. That is the whole pattern-picking process. The mapping from pain to pattern is in the design patterns guide (Strategy for swappable rules, State for lifecycle behavior, Observer for notifications, Factory for creation, and so on).

A design with zero patterns and clean classes beats a design with four patterns glued on. Say "I would use Strategy here because pricing will change" and name the reason.

### Step 6. Code the core

Order matters, because it keeps you from getting stuck:

1. **Enums and small data classes** (`Symbol`, `Move`, `Cell`). Easy, fast, builds momentum.
2. **Interfaces** for the parts that vary.
3. **Entity classes** with their own behavior (`Board.place`, `Board.isFull`).
4. **The coordinator** (`Game`) that ties it together.
5. **A `main`** that plays one scenario start to finish. If it does not run, nothing counts.

Rules while coding: private fields, constructors that make valid objects, meaningful names, small methods, no copy pasted logic. Skip getters and setters you do not need, say "assume getters" and move on.

### Step 7. Extend and stress

Use the remaining minutes to show the design bends. Pick the most likely follow-up yourself ("if we add a bigger board...") and show which class changes. Then mention: invalid input handling, what happens when state is empty or full, and how you would make it thread safe (usually a lock around the coordinator's mutating methods). Section 8 has the common follow-up questions with short answers.

### A layout that works for most problems

| Layer | Contains | Example (Tic Tac Toe) |
| --- | --- | --- |
| Model | Plain data and its own rules | `Board`, `Cell`, `Player`, `Symbol` |
| Logic | Rules that may vary, behind interfaces | `WinningRule`, `MoveValidator` |
| Coordinator | Orchestrates the flow | `Game` |
| Demo | A `main` that runs a scenario | `Main` |

## 3. Worked example: Tic Tac Toe, from requirements to code

Here is the 7 step method on a real problem, showing what you would say and write at each step. Attempt the problem blind first (section 9 explains how), then read this and compare, then redo it from a blank page the next day.

**The question:** *Design a Tic Tac Toe game.*

### Step 1. Clarify

Questions to ask, with the answers you settle on:

- Two players taking turns? **Yes.** Board size? **3x3 to start, but make size a parameter.**
- How does someone win? **A full row, column or diagonal of the same symbol.**
- Draw? **Board full and nobody won.**
- Invalid moves? **Outside the board, cell taken, not your turn, game already over. Reject them and leave the game unchanged.**
- UI, AI opponent, undo, scoreboard across games? **Out of scope.** I will mention how I would add them.

### Steps 2 and 3. Entities and relationships

Nouns from the requirements: game, board, player, symbol, move, cell, rule. `Symbol` and `GameStatus` are fixed sets, so they are enums. A cell is just "empty or one symbol", so it does not need its own class yet. The winning rule gets an interface, for a reason explained in step 5.

<div class="diagram" data-diagram="tictactoe-classes" data-label="Tic Tac Toe class diagram: Game owns one Board, two Players and one WinningRule"></div>

`Game` is the coordinator and holds everything. Arrows point from owner to the thing owned.

### Step 4. Main flow

The front door is one method: `Game.makeMove(player, row, col)`. It returns the game's status after the move. Everything else is behind it.

### Step 5. Where will change hurt?

The likely follow-up is "now support a bigger board, or 4 in a row". Winning is the rule most likely to change, so it goes behind the `WinningRule` interface (a Strategy). Board size is just a constructor argument. I deliberately did **not** make `Board` or `Player` interfaces, because nothing suggests they will have variants, and unneeded interfaces are noise.

### Step 6. The code

Enums and the small class first. They are quick, and they give you momentum.

```java
enum Symbol { X, O }
enum GameStatus { IN_PROGRESS, WON, DRAW }

class Player {
    private final String name;
    private final Symbol symbol;
    Player(String name, Symbol symbol) { this.name = name; this.symbol = symbol; }
    String getName() { return name; }
    Symbol getSymbol() { return symbol; }
}
```

Then the `Board`. It owns the grid and refuses bad placements. Note that `place` validates **before** changing anything, so a rejected move leaves the board untouched.

```java
class Board {
    private final Symbol[][] cells;
    private final int size;
    private int filled = 0;

    Board(int size) { this.size = size; this.cells = new Symbol[size][size]; }

    int size() { return size; }
    Symbol get(int row, int col) { return cells[row][col]; }
    boolean isFull() { return filled == size * size; }

    void place(int row, int col, Symbol s) {
        if (row < 0 || row >= size || col < 0 || col >= size)
            throw new IllegalArgumentException("Cell out of range: " + row + "," + col);
        if (cells[row][col] != null)
            throw new IllegalStateException("Cell already taken: " + row + "," + col);
        cells[row][col] = s;
        filled++;
    }
}
```

The rule interface and its first implementation. Here your DSA instinct helps: after a move, only the row, column and diagonals **through that cell** can have changed, so the check is O(n), not O(n squared).

```java
interface WinningRule {
    boolean isWin(Board board, int lastRow, int lastCol, Symbol symbol);
}

class FullLineRule implements WinningRule {
    public boolean isWin(Board b, int r, int c, Symbol s) {
        int n = b.size();
        boolean row = true, col = true, diag = (r == c), anti = (r + c == n - 1);
        for (int i = 0; i < n; i++) {
            if (b.get(r, i) != s) row = false;
            if (b.get(i, c) != s) col = false;
            if (diag && b.get(i, i) != s) diag = false;
            if (anti && b.get(i, n - 1 - i) != s) anti = false;
        }
        return row || col || diag || anti;
    }
}
```

Finally the coordinator. It checks the turn and the status, delegates to the board and the rule, and updates its own state. It contains no grid logic and no winning logic.

```java
class Game {
    private final Board board;
    private final List<Player> players;
    private final WinningRule rule;
    private int turn = 0;
    private GameStatus status = GameStatus.IN_PROGRESS;
    private Player winner;

    Game(int size, Player p1, Player p2, WinningRule rule) {
        this.board = new Board(size);
        this.players = List.of(p1, p2);
        this.rule = rule;
    }

    GameStatus makeMove(Player p, int row, int col) {
        if (status != GameStatus.IN_PROGRESS) throw new IllegalStateException("Game is over");
        if (p != players.get(turn)) throw new IllegalStateException("Not " + p.getName() + "'s turn");

        board.place(row, col, p.getSymbol());       // throws if invalid, state unchanged
        if (rule.isWin(board, row, col, p.getSymbol())) {
            status = GameStatus.WON; winner = p;
        } else if (board.isFull()) {
            status = GameStatus.DRAW;
        } else {
            turn = (turn + 1) % players.size();
        }
        return status;
    }

    GameStatus getStatus() { return status; }
    Player getWinner() { return winner; }
}
```

And the `main` that proves it runs. Never skip this part.

```java
Player a = new Player("Asha", Symbol.X), b = new Player("Ben", Symbol.O);
Game g = new Game(3, a, b, new FullLineRule());

g.makeMove(a, 0, 0);   // IN_PROGRESS
g.makeMove(b, 1, 0);   // IN_PROGRESS
g.makeMove(a, 1, 1);   // IN_PROGRESS
g.makeMove(b, 2, 0);   // IN_PROGRESS
g.makeMove(b, 0, 1);   // IllegalStateException: Not Ben's turn
g.makeMove(a, 1, 1);   // IllegalStateException: Cell already taken: 1,1
g.makeMove(a, 2, 2);   // WON  (diagonal)
g.makeMove(b, 0, 2);   // IllegalStateException: Game is over
```

Final board after that sequence:

```
X . .
O X .
O . X
```

I ran this exact code on Java 21, including a full-board draw and an out-of-range move (`IllegalArgumentException: Cell out of range: 5,5`).

### Step 7. Extend and stress

The point of this step is to show the design bends. An interviewer will usually ask for one or two of these, so you only need to be ready to talk through the ones they pick:

| Follow-up | What changes | What does not |
| --- | --- | --- |
| Bigger board, 5x5 | `new Game(5, ...)` | Every class |
| K in a row to win | A new `KInRowRule implements WinningRule`, passed to `Game` | `Game`, `Board`, `Player` |
| Undo | Keep a stack of `Move` objects in `Game`, each able to reverse itself (Command pattern) | `Board` rules |
| Computer opponent | `Player` gets a `MoveStrategy` that picks a cell (Strategy pattern) | `Game` flow |
| Two threads calling `makeMove` | Make `makeMove` `synchronized`, since it reads and writes shared state | The logic inside |
| Many games at once | A `GameManager` holding a map from id to `Game` | `Game` itself |

**What to say out loud when you finish:** "The `Game` class only coordinates. Rules live behind an interface, so changing how you win is one new class. Invalid moves throw before any state changes, so the game cannot get into a half-updated state." That sentence alone covers three of the seven scoring points from section 1.

## 4. Roadmap: easy to hard, learning patterns on the way

Three levels, 42 problems. Problems 1 to 18 are the core path. Problems 19 to 42 are the extension set, added for SDE2 depth and to match the awesome-low-level-design list: finish the core first. The ordering rule is simple: each level adds exactly **one new skill** to the one before, so you never face two unknowns at once.

- **Level 1:** modeling only. Classes, relationships, validation. Patterns optional.
- **Level 2:** one named pain per problem, so each one teaches one pattern. This is where [the design patterns guide](#/g/design-patterns) becomes real instead of theory.
- **Level 3:** concurrency, data structures inside a design, and bigger models. Closest to real interview difficulty.

If Java syntax trips you up at any point, the [Java OOP keywords guide](#/g/java-oop-keywords) is the reference.

### Level 1: modeling basics

| # | Problem | What it teaches | Patterns you may use | Time |
| --- | --- | --- | --- | --- |
| 1 | Tic Tac Toe | The full 7 step method on a tiny problem | Strategy (win rule) | 2 hr |
| 2 | Sudoku | Grid model, validation, undo, a solver as a swappable part | Strategy (solver), Command (undo) | 3 hr |
| 3 | Snake and Ladder | Multiple entities, turn loop, configurable rules | Strategy (dice), Factory (board setup) | 3 hr |
| 4 | Library Management | Many to many relationships, search, rules about who can borrow | Strategy (fine, search), Observer (due alerts) | 3 hr |
| 5 | Parking Lot | The most asked classic: types, pricing, allocation | Strategy (fee, slot choice), Factory (vehicles) | 4 hr |
| 29 | Stack Overflow | Shared base for posts, votes, reputation | Observer | 3 hr |
| 30 | Traffic Signal | A timed state machine with a safety rule | State | 3 hr |
| 31 | Task Management | Composable filters and allowed status moves | Strategy, Observer | 3 hr |

### Level 2: one pattern per problem

| # | Problem | The pain that picks the pattern | Pattern | Time |
| --- | --- | --- | --- | --- |
| 6 | Vending Machine | Behavior changes with status (idle, has coin, dispensing) | State | 3 hr |
| 7 | Logger | Messages pass through levels and go to several sinks | Chain of Responsibility, Singleton | 3 hr |
| 8 | Notification System | Many channels, many subscribers, retries | Observer, Strategy, Decorator | 4 hr |
| 9 | Coffee Shop | Optional add-ons in any combination | Decorator, Builder | 3 hr |
| 10 | Text Editor with Undo/Redo | Actions must be stored and reversed | Command, Memento | 4 hr |
| 11 | ATM | State machine plus dispensing notes by denomination | State, Chain of Responsibility | 4 hr |
| 12 | Splitwise | Several ways to split an expense | Strategy, Factory | 4 hr |
| 19 | Voting Machine | Phases that change what is allowed, and one vote per voter | State, Strategy | 3 hr |
| 20 | Meeting Room Scheduler | Time range overlap and a swappable room choice | Strategy, Observer | 3 hr |
| 32 | LinkedIn | Mutual connections and a request lifecycle | State, Observer | 4 hr |
| 33 | Car Rental | Date range overlap and layered pricing | Strategy, State, Factory | 4 hr |
| 34 | Online Auction | Atomic bidding and a closing deadline | State, Observer, locking | 4 hr |
| 35 | Airline Management | Flight versus flight on a date, seat booking | Strategy, State, locking | 4 hr |
| 36 | Social Network | Feed building and notifications | Observer | 4 hr |
| 37 | Restaurant Management | Table states, kitchen tickets, bill rules | State, Command, Decorator | 4 hr |

### Level 3: concurrency and bigger models

| # | Problem | What it adds | Pattern or skill | Time |
| --- | --- | --- | --- | --- |
| 13 | LRU Cache | A data structure inside a design, generics, thread safety | Strategy (eviction) | 3 hr |
| 14 | Rate Limiter | Several algorithms behind one interface, concurrent counters | Strategy, locking | 4 hr |
| 15 | Elevator System | State, scheduling, requests arriving at any time | State, Strategy | 5 hr |
| 16 | BookMyShow | Seat locking so two people cannot book the same seat | Locking, Observer | 5 hr |
| 17 | Chess | Polymorphic pieces, move validation, history | Template Method, Command | 5 hr |
| 18 | Cab Booking | Matching riders to drivers, trip lifecycle | Strategy, State, Observer | 5 hr |
| 21 | In-Memory Key Value Store | Expiry, a background sweeper, an injectable clock | Strategy (eviction), locking | 4 hr |
| 22 | Pub-Sub | One queue and worker per subscriber, backpressure | Observer, Strategy | 4 hr |
| 23 | Task Scheduler | A priority queue plus one dispatcher thread, missed wake ups | Command, locking | 4 hr |
| 24 | Hotel Booking | Date range overlap, holds, lifecycle | State, Strategy, locking | 4 hr |
| 25 | Food Delivery | Order state machine, partner assignment | State, Strategy, Observer | 5 hr |
| 26 | Chat Application | Per recipient delivery status, ordering, offline queue | Mediator, Observer | 4 hr |
| 27 | Stock Exchange | Heaps for price time priority, partial fills | Strategy, Observer, locking | 5 hr |
| 28 | Digital Wallet | Atomic transfers, deadlock, idempotency | State, Adapter, locking | 4 hr |
| 38 | CricInfo | Ball events and a scoreboard derived from them | Observer, Strategy | 5 hr |
| 39 | Course Registration | A list of rules, a waitlist, atomic enrollment | Chain of Responsibility, locking | 5 hr |
| 40 | Online Shopping | Cart versus order, not overselling stock | State, Strategy, locking | 5 hr |
| 41 | Music Streaming | A player state machine and play order | State, Strategy, Observer | 4 hr |
| 42 | Concurrency drills | Nine small threading exercises | Semaphores, locks, conditions | 6 hr |

Times are for solving it yourself, writing and running the code, and then reviewing. They are not interview time. In the room you get 45 minutes.

**How much a real interview asks.** One core problem with the requirements you clarified, working code for the main flow, and about one follow-up. Practice that. Stacking several extensions on one problem (an n x n board with undo and a computer player, say) is more than any single interview asks, so the follow-up toggles in the question banks list at most two, and you only need one.

**How this lines up with the awesome-low-level-design repo.** That repo is the most widely shared list of LLD problems, so it is worth knowing which of yours are on it. Its own difficulty labels differ from the levels here, because this plan orders by one new skill at a time.

<details><summary>Problem by problem map to the repo</summary>

| Repo difficulty | Problems in the repo | Where they are here |
| --- | --- | --- |
| Easy | Parking Lot, Stack Overflow, Vending Machine, Logging Framework, Traffic Signal, Coffee Vending Machine, Task Management | 5, 29, 6, 7, 30, 9, 31 |
| Medium | ATM, LinkedIn, LRU Cache, Tic Tac Toe, Pub Sub, Elevator, Car Rental, Online Auction, Hotel Management, Digital Wallet, Airline Management, Library Management, Social Network, Restaurant Management, Concert Ticket Booking | 11, 32, 13, 1, 22, 15, 33, 34, 24, 28, 35, 4, 36, 37, 16 |
| Hard | CricInfo, Splitwise, Chess, Snake and Ladder, Ride Sharing, Course Registration, Movie Ticket Booking, Online Shopping, Stock Brokerage, Music Streaming, Food Delivery | 38, 12, 17, 3, 18, 39, 16, 40, 27, 41, 25 |
| Concurrency set | The nine drills | 42, and 21 for the cache with TTL |
| Not in the repo | Sudoku, Notification System, Text Editor, Rate Limiter, Voting Machine, Meeting Room Scheduler, Task Scheduler, Chat Application | 2, 8, 10, 14, 19, 20, 23, 26 |

</details>

### Suggested pace

| Week | Do | Goal |
| --- | --- | --- |
| 1 | Problems 1 to 3 | Method feels natural. You stop starting with code. |
| 2 | Problems 4 and 5, then redo problem 1 in 30 min | Relationships and the first real pattern choices |
| 3 | Problems 6 to 9 | Patterns arrive from pain, not memory |
| 4 | Problems 10 to 12 | Undo, state machines, and swappable rules feel routine |
| 5 | Problems 13 to 15 | Concurrency basics: where a lock goes and why |
| 6 | Problems 16 to 18, then two mock rounds under a 45 minute timer | Interview conditions |
| 7 | Problems 19 to 21 | Time ranges, expiry and a clock you can control |
| 8 | Problems 22 and 23 | Producer consumer and wake ups between threads |
| 9 | Problems 24 to 26 | Booking conflicts, long lifecycles, per user state |
| 10 | Problems 27 and 28, then two more mock rounds | Money, ordering and atomic steps |
| 11 | Problems 29 to 31 and 32 to 34 | Quick wins from the repo list, then bidding and requests |
| 12 | Problems 35 to 37 and 38 to 41 | Booking, social and catalog style problems |
| 13 | Problem 42 (concurrency drills) | Locking becomes routine |

If you are short on time, the highest value subset is: **Tic Tac Toe, Parking Lot, Vending Machine, Logger, Splitwise, LRU Cache, Elevator, BookMyShow**. Those eight cover most of what gets asked.

## 5. Level 1 question bank

Each problem has the question as an interviewer would say it, the requirements you should **confirm** (these are the answers you would get if you asked), questions worth asking, and toggles you open only after your own first attempt. Try it blind first, even if you get it wrong. The struggle is the practice.

### 5.1 Tic Tac Toe

Solved step by step in section 3. Do not just reread it. Redo it from a blank page in 30 minutes. That is the whole exercise: a real interview gives you one problem and about one follow-up, not a pile of extensions.

If you have time left, pick **one** extension, not all of them: a bigger board, or undo, or a computer player. Doing two together is more than an interview asks for.

### 5.2 Sudoku

**The question.** *Design a Sudoku game.*

**Requirements to confirm**

- A 9x9 grid made of nine 3x3 boxes. A puzzle starts with some cells **pre-filled and locked**.
- The player places a digit 1 to 9 in an empty cell, or clears a cell they filled.
- A digit may not repeat in its row, its column, or its 3x3 box. An invalid move is **rejected with a reason**.
- The puzzle is solved when every cell is filled and valid.
- Undo and redo of moves. A hint that reveals one correct cell.
- Out of scope: generating new puzzles, a UI, a timer.

**Questions worth asking:** Should invalid moves be rejected or accepted and highlighted? Do we need to support other sizes like 4x4 or 16x16? Does the puzzle always have a unique solution? Does the hint need a solver?

<details><summary>Hint: entities and relationships</summary>

`Game` (coordinator) has a `Board`. `Board` has a grid of `Cell`s. A `Cell` holds a value and a `locked` flag, which is why a `Cell` class is worth having here, unlike in Tic Tac Toe. A `Move` records the row, column, old value and new value. `MoveHistory` holds the undo and redo stacks. `SudokuSolver` is an interface.

</details>

<details><summary>Hint: where the patterns fit</summary>

**Command** for undo and redo: each `Move` can `apply()` and `undo()` itself, and the history is two stacks of them. **Strategy** for the solver: `interface SudokuSolver { boolean solve(Board b); }` with a `BacktrackingSolver` first. The hint feature then just solves a copy of the board and reveals one cell. Validation can be a separate `MoveValidator` if the rules might change.

</details>

<details><summary>Hint: the DSA part you already know</summary>

Checking "does this digit repeat" by scanning is O(9) per move, which is fine. For the solver, keep three arrays of sets or bitmasks (one per row, column and box) so each check is O(1). Do not spend more than 10 minutes here in an interview. The solver is one box in the design.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Support 4x4 and 16x16. (Box size is the square root of the grid size. Make size a constructor argument and compute the box.)
- Generate puzzles by difficulty. (A `PuzzleGenerator` with a difficulty enum that controls how many cells you blank out. Builder or Factory.)

</details>

### 5.3 Snake and Ladder

**The question.** *Design Snake and Ladder for N players on a 10x10 board.*

**Requirements to confirm**

- Cells are numbered 1 to 100. Every player starts off the board at 0.
- Players take turns in a fixed order. On a turn, roll a die (1 to 6) and move that many cells.
- If you land on a **snake's head**, you slide to its tail. If you land on a **ladder's bottom**, you climb to its top.
- You must land **exactly** on 100 to win. If the roll would overshoot, you stay put.
- The first player to reach 100 wins. Snakes and ladders are given as input and must be valid: a snake goes down, a ladder goes up, and no cell has two of them.

**Questions worth asking:** Exact landing or overshoot allowed? One die or two? Does the game continue to rank everyone, or stop at the first winner? Can a ladder's top be a snake's head?

<details><summary>Hint: entities and relationships</summary>

`Game` has a `Board`, a queue of `Player`s and a `Dice`. `Board` has a size and one map from "start cell" to "end cell" holding **both** snakes and ladders, since they behave the same way (a jump). `Player` has a name and a position. A queue (`Deque<Player>`) gives you the turn order for free: poll from the front, play, add to the back.

</details>

<details><summary>Hint: where the patterns fit</summary>

**Strategy** for `Dice`: a normal random die for the game, and a fixed-sequence die for tests. That is also your answer to "how do you test random behavior". An overshoot rule can be another Strategy if the interviewer wants both versions.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Use two dice. Roll again on a six. (Dice implementation changes, nothing else.)
- Continue until every player finishes and print rankings.

</details>

### 5.4 Library Management System

**The question.** *Design a library where members borrow and return books.*

**Requirements to confirm**

- The library holds books. A book (title, author, ISBN) can have **several physical copies**.
- A member can borrow up to 5 copies at a time, for 14 days.
- A late return costs a fine per day late.
- Members can search by title, author or ISBN.
- If every copy of a book is out, a member can **reserve** it and is notified when a copy is returned.

**Questions worth asking:** One branch or many? Different limits for students and staff? Are there e-books with no physical copy? Is the fine rate fixed?

<details><summary>Hint: entities and relationships</summary>

The key insight: `Book` (the title) and `BookCopy` (one physical item with its own id and status) are **different classes**. A `Loan` connects one `Member` to one `BookCopy` with a borrow date and a due date. A `Reservation` connects a `Member` to a `Book`. `Library` is the coordinator with `borrow`, `returnCopy`, `reserve` and `search`.

</details>

<details><summary>Hint: where the patterns fit</summary>

**Strategy** for fine calculation (flat per day, or growing per week) and for borrowing limits per member type. **Observer** for reservations: when a copy is returned, the library notifies the first waiting member. Search can be a `SearchStrategy` per field, or one `Predicate`.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Several branches, with transfers between them.
- A member type with a different limit and loan period (no `if (member.type == ...)`).

</details>

### 5.5 Parking Lot

**The question.** *Design a parking lot.* This is the most commonly asked LLD problem, so spend the most effort on it.

**Requirements to confirm**

- Several floors. Each floor has slots of different sizes (motorcycle, compact, large).
- Vehicles come in types (motorcycle, car, truck). A vehicle may only use a slot big enough for it.
- At the entry gate, the system allocates a free slot and issues a **ticket**.
- At the exit gate, the ticket is scanned, the **fee** is computed from the duration and vehicle type, the payment is taken and the slot is freed.
- If no slot is free, the entry is refused with a clear message.
- The lot can show free slots per floor.

**Questions worth asking:** How is the fee calculated, hourly, flat, tiered? How do we choose among free slots (first free, nearest to entry)? Multiple entrances at once? Do we need to support electric charging slots? Reservations?

<details><summary>Hint: entities and relationships</summary>

`ParkingLot` has `Floor`s, a floor has `Slot`s, each slot has a type and knows whether it is free. `Vehicle` has a plate number and a type. `Ticket` links a vehicle, a slot, and an entry time. `ParkingLot` has `park(vehicle)` returning a `Ticket`, and `exit(ticket)` returning a fee.

</details>

<details><summary>Hint: where the patterns fit</summary>

**Strategy** twice: `SlotAllocationStrategy` (first free, nearest to entrance, lowest floor) and `FeeStrategy` (hourly, flat, per vehicle type). Those are the two things an interviewer will ask you to change. **Factory** to build vehicles or tickets from a type. **Singleton** for the lot itself is common in answers, but a plain object passed where needed is easier to test, so say that out loud.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Two cars arrive at the same instant. How do you stop both getting the same slot? (Allocation must be atomic, so lock the allocation step or use a concurrent structure.)
- Add electric vehicle charging slots with a different fee.

</details>

### 5.6 Stack Overflow

**The question.** *Design a question and answer site like Stack Overflow.*

**Requirements to confirm**

- Users post questions with tags, and other users post answers.
- Questions and answers can have comments.
- Users upvote or downvote questions and answers.
- Votes change the author's reputation.
- The asker can accept one answer. Questions can be searched by tag or keyword.

**Questions worth asking:** Can a user vote on their own post? Can one user vote twice on the same post? Is edit history kept?

<details><summary>Hint: the pain and the pattern</summary>

Questions and answers share a lot (author, body, votes, comments), so give them a small common base or a `Votable` interface. Reputation changes whenever a vote happens: let the vote publish an event and let a reputation listener react (**Observer**), so voting code does not know about reputation rules. Keep a tag to questions map so search by tag does not scan everything.

The trap is voting. Store `Map<userId, VoteType>` on each post. Changing your vote then replaces the old one instead of adding a second.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Badges awarded at reputation milestones. (Another listener.)
- Flagging a question as a duplicate and closing it.

</details>

### 5.7 Traffic Signal Control System

**The question.** *Design a traffic signal controller for one intersection.*

**Requirements to confirm**

- An intersection has several roads, each with a light that is red, yellow or green.
- Lights cycle in a fixed order, and each color lasts a configurable time.
- Conflicting roads must never be green at the same time.
- An operator can override the cycle in an emergency.

**Questions worth asking:** Pedestrian crossings? Several intersections that must coordinate?

<details><summary>Hint: the pain and the pattern</summary>

Each light is a **State** machine: red, then green, then yellow, then back to red. Each state knows how long it lasts and what comes next, so the controller has no `if (color == ...)` chain. A controller decides which group of compatible roads is green and drives the timers from a scheduler thread.

Safety is the point of this problem. Enforce "two conflicting roads are never green together" **inside the controller**, not by trusting the configuration. Take the clock or scheduler as a constructor argument so you can test a whole cycle without waiting.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- A pedestrian button that requests a crossing phase.
- Emergency override that turns every light red except one lane.

</details>

### 5.8 Task Management System

**The question.** *Design a task management app, like a small Trello or Jira.*

**Requirements to confirm**

- Users create tasks with a title, description, due date and priority.
- A task has an assignee and a status: to do, in progress, done.
- Users can list tasks filtered by status, assignee or priority, and sorted by due date.
- Users can reassign a task.

**Questions worth asking:** Can status go backwards? Can a task have subtasks? Are there projects or boards?

<details><summary>Hint: the pain and the pattern</summary>

The list screen will gain filters over time, so make each filter a small predicate (`Predicate<Task>` or your own `TaskFilter`) and combine them. Adding a filter is then a new class, not an edit to one big search method (**Strategy**). Status moves are limited (done does not jump back to to do without a reason), so give the status enum an allowed next set, or use **State**. Tell the new assignee about an assignment through **Observer**.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Subtasks, where a parent is done only when all children are done. (Composite.)
- Recurring tasks.

</details>

## 6. Level 2 question bank

Same format as Level 1, with one change: the **pattern is hidden** inside the toggle. Before you open it, find the pain yourself: "what here will change, and what would I have to edit when it does?" Then check your answer. The patterns guide has the full explanation of each pattern.

### 6.1 Vending Machine

**The question.** *Design a vending machine.*

**Requirements to confirm**

- The machine holds products in slots, each with a code, price and quantity.
- A user inserts coins or notes, selects a product code, and receives the product and change.
- It rejects the selection if the money is not enough, or if the product is sold out.
- The user can cancel before dispensing and get the money back.
- An admin can restock.

**Questions worth asking:** Which coins and notes? Can the machine run out of change? Card payments? What if the user selects before paying?

<details><summary>Hint: the pain and the pattern</summary>

The machine reacts to the same button differently depending on where it is in its cycle: pressing "select" before inserting money means "insert money first", after inserting means "dispense". Without a pattern you get an `if (state == ...)` ladder in every method. That is **State**: one class per state (`IdleState`, `HasMoneyState`, `DispensingState`, `OutOfStockState`), each deciding what an action means and which state comes next. `VendingMachine` forwards every call to its current state. `Inventory` is a separate class so the machine does not know about slots.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Add a new state (maintenance mode). It should be one new class.
- Return change using the fewest coins. (A small Strategy for the change algorithm.)

</details>

### 6.2 Logger

**The question.** *Design a logging library.*

**Requirements to confirm**

- Log levels: DEBUG, INFO, WARN, ERROR. A logger has a minimum level and ignores anything below it.
- Messages can go to several destinations: console, file, and later a remote service.
- Each message has a timestamp, level, and text, formatted consistently.
- One logger is shared across the application.

**Questions worth asking:** Can different destinations have different minimum levels? Does it need to be thread safe? Async writing?

<details><summary>Hint: the pain and the pattern</summary>

Two separate pains. (1) A message must be handled by every appender that cares about its level: **Chain of Responsibility**, with a handler per level that prints and optionally passes the message along. (2) There must be exactly one logger: **Singleton** (holder idiom or enum). Destinations are an `Appender` interface (**Strategy**), and the format is a `Formatter` interface. Mention that real libraries like Log4j do all of this.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Add a Slack appender without editing the logger.
- Thread safety: two threads writing to the same file.

</details>

### 6.3 Notification System

**The question.** *Design a system that sends notifications to users by email, SMS and push.*

**Requirements to confirm**

- Several channels. A user chooses which channels they want.
- A system event (order shipped, payment failed) triggers a notification to interested users.
- New channels must be easy to add.
- Failed sends are retried up to 3 times.

**Questions worth asking:** Templates per event? Scheduling for later? Rate limiting per user? Is delivery guaranteed?

<details><summary>Hint: the pain and the pattern</summary>

Three pains, three patterns. Many unknown listeners for one event: **Observer** (users or channels subscribe to an event type). Many ways to send: **Strategy** or **Factory**, a `NotificationChannel` interface with `EmailChannel`, `SmsChannel`, `PushChannel`. Optional extras around sending (retry, logging, rate limit): **Decorator**, where `RetryingChannel` wraps any channel and retries on failure.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Add WhatsApp. (One new channel class.)
- Add a per-user limit of 5 notifications an hour. (Another decorator.)

</details>

### 6.4 Coffee Shop

**The question.** *Design a coffee ordering system where drinks can have add-ons.*

**Requirements to confirm**

- Base drinks (espresso, latte, tea) with different prices.
- Add-ons (milk, sugar, caramel, whipped cream), any number, any combination, each with its own price.
- An order shows a description and a total price.
- Prices and add-ons change often.

**Questions worth asking:** Can the same add-on be applied twice? Sizes? Discounts?

<details><summary>Hint: the pain and the pattern</summary>

With 4 add-ons, subclassing gives 16 combinations and doubles with every new add-on. That is **Decorator**: each add-on wraps a `Coffee`, implements `Coffee` and adds its own price. If the interviewer instead emphasizes building a complex order with many optional parts (size, milk type, shots), use **Builder** for the order object. You can combine them: Builder picks base and size, Decorators add toppings.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- A "happy hour" discount that applies to the whole order. (Another decorator, or a pricing Strategy.)
- Remove an add-on from an existing order. (Why Decorator makes this awkward, and what you would do instead.)

</details>

### 6.5 Text Editor with Undo and Redo

**The question.** *Design a simple text editor with insert, delete, undo and redo.*

**Requirements to confirm**

- The document is text. Operations: insert text at a position, delete a range.
- Undo reverses the last operation. Redo re-applies the last undone operation.
- A new operation after an undo clears the redo history.
- Support at least 100 undo steps.

**Questions worth asking:** Cursor and selection? Copy and paste? Multiple documents? Is memory a concern for long histories?

<details><summary>Hint: the pain and the pattern</summary>

You need to store, replay and reverse actions, which means turning actions into objects. That is **Command**: `InsertCommand` and `DeleteCommand` each implement `execute()` and `undo()`. A `History` holds two stacks, undo and redo. Each command stores what it needs to reverse itself (the deleted text, the position). If the interviewer pushes on memory, mention **Memento**: store full snapshots every N operations instead of per-operation commands.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Group several keystrokes into one undo step. (A composite command.)
- Add "replace all" so it undoes as one step.

</details>

### 6.6 ATM

**The question.** *Design an ATM.*

**Requirements to confirm**

- A user inserts a card, enters a PIN, and picks an action: check balance, withdraw, deposit.
- Three wrong PINs blocks the card.
- Withdrawals are paid in notes (2000, 500, 100). The ATM has limited notes of each kind and can run out.
- The bank account is checked and debited. A withdrawal is rejected if there are insufficient funds or notes.

**Questions worth asking:** Daily withdrawal limit? Receipts? What if the ATM crashes mid-withdrawal?

<details><summary>Hint: the pain and the pattern</summary>

Two patterns, and the combination is the classic answer. The ATM has a lifecycle (no card, card inserted, PIN verified, choosing an action): **State**. Dispensing notes is a chain: try 2000s, pass the remainder to the 500 handler, then 100s: **Chain of Responsibility**, one handler per denomination. The bank is a separate `BankService` interface so the ATM does not know how accounts are stored.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Add a 200 rupee note. (One new handler in the chain.)
- Handle a withdrawal the machine cannot make exactly, like 150 with no 50s.

</details>

### 6.7 Splitwise

**The question.** *Design an expense sharing app.*

**Requirements to confirm**

- Users add an expense paid by one person and shared by several.
- Split types: equal, exact amounts, and percentages.
- The app tracks who owes whom, and can show a user's balances.
- Users can settle up.

**Questions worth asking:** Groups? Simplifying debts (A owes B, B owes C)? Currencies? Rounding of uneven splits?

<details><summary>Hint: the pain and the pattern</summary>

Three split types and likely more later: **Strategy**, `interface SplitStrategy { List<Share> split(double amount, List<User> users, ...) }` with equal, exact and percent implementations, and a **Factory** that picks the right one from a type. Balances are a map from user to a map of user to amount owed. Validate that exact amounts add up to the total and percentages add up to 100.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Debt simplification, to minimize the number of payments. (The DSA part: net balances, then match the largest creditor with the largest debtor.)
- Notify users when an expense is added. (Observer.)

</details>

### 6.8 Voting Machine

**The question.** *Design an electronic voting machine for an election.*

**Requirements to confirm**

- An election has a name and a list of candidates.
- A voter is identified by an id and can vote once, for one candidate.
- The election has phases: not started, open, closed. Votes are accepted only while it is open.
- Results can be read only after it is closed: the full tally and the winner.

**Questions worth asking:** Must the vote be secret (nobody can link a ballot to a voter)? What happens on a tie? Several machines in one election? Other counting rules, like ranked choice?

<details><summary>Hint: the pain and the pattern</summary>

Two pains. First, the same call means different things depending on the phase: `castVote` works only when open, `getResults` only when closed. That is **State**, with `NotStartedState`, `OpenState` and `ClosedState`, and an illegal call throws a clear exception from the state itself. Second, the counting rule can change (most votes wins, majority needed with a runoff, ranked choice). That is **Strategy**: `interface TallyStrategy { Result count(List<Ballot> ballots); }`.

Secrecy is a modeling decision. Keep **two separate collections**: a `Set<String> votedIds` (who has voted) and a list or counter of ballots (what was chosen), with nothing linking them. For concurrency, `votedIds.add(id)` on a concurrent set returns false if the id was already there, so that single call is your atomic "has this person voted" check. A separate `contains` followed by `add` is the classic check-then-act race.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Several machines in one election: each keeps its own tally, and a coordinator merges them. What must be true for the merge to be correct?
- An audit log of every vote event without breaking secrecy. (Observer, logging the event but not the choice.)

</details>

### 6.9 Meeting Room Scheduler

**The question.** *Design a system to book meeting rooms in an office.*

**Requirements to confirm**

- Rooms have a name and a capacity.
- A user books a room for a time range and an attendee count.
- Two bookings in the same room must never overlap.
- A user can cancel a booking and search which rooms are free for a time range.

**Questions worth asking:** Recurring meetings? Buffer time between meetings? Several time zones? When many rooms fit, which one should be chosen?

<details><summary>Hint: the pain and the pattern</summary>

The heart of it is the overlap test. Treat each booking as a half open range `[start, end)`. Two ranges overlap exactly when `start1 < end2 && start2 < end1`. Half open means a meeting ending at 10:00 and one starting at 10:00 do not clash.

Per room, keep bookings in a `TreeMap` keyed by start time. To check a new booking, look only at the entry just before and just after it (`floorEntry`, `ceilingEntry`), which is O(log n) instead of scanning everything. Choosing among free rooms is a policy that will change: **Strategy**, `RoomSelectionStrategy`, with implementations like smallest room that fits, or least used. Notify attendees through **Observer**.

The trap is two people booking the same slot at the same moment. The check and the insert must be one atomic step, so lock per room (not one global lock, or rooms block each other).

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Recurring meetings, such as every Monday for 8 weeks. Does one conflict cancel the whole series?
- Find the first 30 minute slot when a list of people are all free.

</details>

### 6.10 LinkedIn

**The question.** *Design a professional networking site like LinkedIn.*

**Requirements to confirm**

- Users have a profile with a headline and work experience.
- A user sends a connection request, and the other user accepts or rejects it.
- Users post updates that their connections can see in a feed.
- Companies post jobs and users apply.
- Users can search for people by name or company.

**Questions worth asking:** Can a user withdraw a request? What shows in the feed and in what order? Do we need "second degree" connections?

<details><summary>Hint: the pain and the pattern</summary>

A connection is mutual, so when a request is accepted add each user to the other's connection set. A request moves from pending to accepted or rejected, which is **State**. Notify users of requests and accepted connections with **Observer**. The feed is the connections' posts sorted by time, which is enough to build in an interview. Search filters are small predicates you combine.

The cheap traps: connecting to yourself, and sending the same request twice.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Show second degree connections. (Breadth first search, depth two.)
- Recommend jobs that match a profile.

</details>

### 6.11 Car Rental System

**The question.** *Design a car rental system.*

**Requirements to confirm**

- Branches hold cars of different types with a price per day.
- A customer searches cars by type and dates, reserves one and pays.
- A car cannot have two overlapping reservations.
- On return, the fee is calculated, including a late fee.

**Questions worth asking:** Pick up and drop off at different branches? Add ons like insurance? Deposit?

<details><summary>Hint: the pain and the pattern</summary>

The overlap rule is the same half open date range check as the hotel and the meeting room: `start1 < end2 && start2 < end1`. Pricing has several rules (daily rate, weekly discount, late fee): **Strategy**. A reservation moves through reserved, picked up, returned, cancelled: **State**. Creating cars by type is a small **Factory**. Checking free and reserving must be one atomic step per car.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Insurance and child seat add ons. (Decorator on the price.)
- A fee when a car is dropped at a different branch.

</details>

### 6.12 Online Auction System

**The question.** *Design an online auction system.*

**Requirements to confirm**

- A seller lists an item with a starting price and an end time.
- Bidders place bids. A bid must beat the current highest by a minimum step.
- When time is up, the highest bidder wins and the auction closes.
- A bidder is told when they are outbid.

**Questions worth asking:** A reserve price? Can a seller bid on their own item? What if two bids arrive at the same instant?

<details><summary>Hint: the pain and the pattern</summary>

An auction is scheduled, open or closed: **State**, and a bid in the wrong state is rejected by the state. Outbid alerts go through **Observer**. The core step is "compare with the highest bid and replace it", which must be atomic, so lock **per auction** (not one global lock).

The trap is a bid arriving right at the end time. Read the clock inside the same lock that accepts the bid, so a bid cannot slip through after closing. Close the auction with a scheduled task, or check lazily whenever someone reads it.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Automatic bidding up to a maximum the user sets.
- Extend the end time if a bid arrives in the last minute.

</details>

### 6.13 Airline Management System

**The question.** *Design an airline booking system.*

**Requirements to confirm**

- Flights run between airports on a schedule.
- A customer searches flights by origin, destination and date.
- A customer books seats in a class (economy, business) for one or more passengers.
- A seat can hold only one passenger. A booking can be cancelled.

**Questions worth asking:** Connecting flights? Can the customer pick a seat? Overbooking?

<details><summary>Hint: the pain and the pattern</summary>

The modeling trap is **a flight versus a flight on a specific day**. Keep a `Flight` (route, times) and a `FlightInstance` (that flight on one date, which owns the seats). Seat booking needs check and mark as one atomic step, or two customers get the same seat. Price by class and fare rules is a **Strategy**. A booking has a lifecycle (held, confirmed, cancelled): **State**.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Connecting flights as one trip. (A route search over airports.)
- A seat map where the customer picks a seat.

</details>

### 6.14 Social Network (like Facebook)

**The question.** *Design a social network.*

**Requirements to confirm**

- Users send and accept friend requests.
- Users post text or photos. Friends see them in a feed, newest first.
- Users like and comment on posts.
- Users get notifications for friend requests, likes and comments.

**Questions worth asking:** Who can see a post (public, friends, only me)? Can users unfriend or block?

<details><summary>Hint: the pain and the pattern</summary>

Friendship is mutual, so store it on both sides. Build the feed by collecting friends' posts and sorting by time. That is the simple **pull** approach and is right for a first answer. Name the **push** approach (copy the post into each friend's feed when it is made) as a follow up. Notifications are **Observer**. Post visibility is an enum checked when building the feed.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Rank the feed by more than time.
- "People you may know", based on mutual friends.

</details>

### 6.15 Restaurant Management System

**The question.** *Design a system to run a restaurant.*

**Requirements to confirm**

- Tables have a capacity and a status. Customers can reserve a table for a time and party size.
- A waiter takes an order from the menu for a table.
- The kitchen receives the order and updates its status.
- The bill adds tax and service charge, and the customer pays.

**Questions worth asking:** Can a dish be marked sold out? Split bills? Takeaway orders?

<details><summary>Hint: the pain and the pattern</summary>

A table is free, reserved or occupied: **State**. Reservations reuse the time range overlap check. An order is a **Command**-like ticket sent to the kitchen, and the waiter is told when it is ready (**Observer**). Bill rules (tax, service charge, discount) are small pricing steps you can chain, with **Strategy** or **Decorator**.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Split a bill equally or by item.
- Hide dishes that are sold out in real time.

</details>

## 7. Level 3 question bank

These add concurrency and bigger models. Before you start, read the checklist below. Almost every Level 3 follow-up is one of these four questions.

**The concurrency checklist.** For any shared state, ask:

1. **What is shared?** (the cache map, the seat table, the counter, the elevator queue)
2. **Who can touch it at the same time?** (two users, two requests, a timer thread)
3. **What is the smallest step that must happen as one unit?** (check a seat is free **and** mark it taken)
4. **How do I make that step atomic?** (`synchronized` on a method or block, a `ReentrantLock`, or an atomic or concurrent class like `AtomicInteger` and `ConcurrentHashMap`)

The classic bug is a **check-then-act** race: two threads both see "free", both proceed, both book. The fix is to make the check and the act one atomic step. In an interview, first design it single threaded and correct, then say where the lock goes.

### 7.1 LRU Cache

**The question.** *Design an LRU cache with a fixed capacity.*

**Requirements to confirm**

- `get(key)` returns the value or nothing, and marks the key as most recently used.
- `put(key, value)` inserts or updates. If the cache is full, it evicts the **least recently used** entry first.
- Both operations run in O(1).
- It works for any key and value types (generics).

**Questions worth asking:** Thread safe? Should eviction policy be swappable (LRU now, LFU later)? Expiry times per entry?

<details><summary>Hint: the data structure and the design</summary>

O(1) for both needs a **HashMap** (key to node, for lookup) plus a **doubly linked list** (order of use, for move to front and evict from the back). Write your own with a `Node<K,V>` class and two sentinel nodes (head and tail) to avoid null checks. Then say that in real Java `LinkedHashMap` with `accessOrder = true` and an overridden `removeEldestEntry` does this in a few lines, but interviewers usually want the manual version.

For the design part, put eviction behind `interface EvictionPolicy<K> { void keyAccessed(K k); K evict(); }`, with `LruPolicy` first. That is **Strategy**, and it makes "now add LFU" a new class.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Make it thread safe. (Simplest: `synchronized` on `get` and `put`, since `get` also mutates the order. Better under heavy load: lock striping, or say it is a trade off.)
- Add a time to live per entry.

</details>

### 7.2 Rate Limiter

**The question.** *Design a rate limiter that allows at most N requests per user per time window.*

**Requirements to confirm**

- `allow(userId)` returns true or false.
- Limits are configured per user or per API (for example 100 per minute).
- It must be accurate under concurrent requests.

**Questions worth asking:** Which algorithm (fixed window, sliding window, token bucket)? Single machine or distributed? Different limits per user tier?

<details><summary>Hint: the pain and the pattern</summary>

Several algorithms with the same job is **Strategy**: `interface RateLimiter { boolean allow(String userId); }` with `FixedWindowLimiter`, `SlidingWindowLimiter`, `TokenBucketLimiter`. Know the trade offs: fixed window is simplest but allows a burst of double the limit at a window boundary, sliding window is accurate but stores timestamps, token bucket allows controlled bursts and is the most commonly used. Keep a `ConcurrentHashMap<String, Bucket>` of per user state. The check-then-act race is the main trap, so the update of a bucket must be atomic (synchronize on the bucket, not on the whole limiter).

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Make it work across several servers. (State moves to a shared store like Redis. Say that you would use atomic operations there too.)
- Different limits per tier, without `if (tier == ...)`.

</details>

### 7.3 Elevator System

**The question.** *Design an elevator system for a building.*

**Requirements to confirm**

- A building with F floors and E elevators.
- Outside call: a person on floor 5 presses "up" or "down". Inside call: a person presses a destination floor.
- The system assigns an elevator to an outside call.
- An elevator moves up or down, stops at requested floors on its way, and opens its doors.

**Questions worth asking:** How is an elevator chosen (nearest, least busy)? Capacity limits? Do we simulate time or just model the state? Priority floors, maintenance mode?

<details><summary>Hint: the pain and the pattern</summary>

Two pains. An elevator's behavior depends on its status (idle, moving up, moving down, doors open, out of service): **State**. Choosing which elevator gets a call is a rule that will change: **Strategy**, `interface DispatchStrategy { Elevator pick(List<Elevator> elevators, Request r); }`. Each elevator keeps its own sorted set of floors to visit in its current direction (the SCAN idea from disk scheduling, so you already know it). `ElevatorController` coordinates and `Request` is a small class with floor and direction. Add **Observer** for floor displays.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Change dispatch to "least loaded". (A new strategy class.)
- Add an express elevator that skips floors.

</details>

### 7.4 BookMyShow (movie ticket booking)

**The question.** *Design a movie ticket booking system.*

**Requirements to confirm**

- Cities have theatres, theatres have screens, screens run shows (a movie at a time), shows have seats.
- A user searches shows by movie and city, picks seats, and pays.
- Two users must **never** book the same seat for the same show.
- Selected seats are held for a few minutes while the user pays, and released if payment does not complete.

**Questions worth asking:** Seat categories and prices? Cancellation and refunds? Does the hold timeout matter? Payment as a black box?

<details><summary>Hint: the data model and the hard part</summary>

Model: `Movie`, `Theatre`, `Screen`, `Show` (movie plus screen plus time), `ShowSeat` (a seat **for one show**, with a status of available, locked or booked), `Booking`, `Payment`. Notice that `Seat` (physical) and `ShowSeat` (status in one show) are different, like Book and BookCopy in the library problem.

The hard part is the race. Locking seats is check-then-act: "if all chosen seats are available, mark them locked". Do it atomically per show (synchronize on the show, or lock per seat in a fixed order to avoid deadlock). Locked seats carry an expiry time. A scheduled task, or a check at read time, releases expired locks. Payment success turns locked into booked, failure or timeout turns locked back into available.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Two users select the same seat at the same moment. Walk through exactly what happens.
- Why lock seats in a consistent order? (Two users each wanting seats A and B in opposite order would otherwise deadlock.)

</details>

### 7.5 Chess

**The question.** *Design a two player chess game.*

**Requirements to confirm**

- An 8x8 board, two players, white moves first, standard pieces.
- Each piece type moves differently. A move is invalid if the path is blocked, it captures your own piece, or it leaves your own king in check.
- Detect check and checkmate. Record the move history.
- Out of scope: a computer opponent, a UI, castling and en passant (mention them, then skip).

**Questions worth asking:** Which special moves are required? Do we need undo? Timers?

<details><summary>Hint: the pain and the pattern</summary>

Pieces are the textbook case for **polymorphism**: an abstract `Piece` with `abstract List<Move> possibleMoves(Board b)`, and `Rook`, `Bishop`, `Knight` and so on override it. The board never asks "what kind of piece is this?". Shared logic such as "slide in a direction until blocked" lives in the abstract parent (rook, bishop and queen reuse it, a small **Template Method**). Move history is a list of `Move` objects, and **Command** gives you undo.

Be explicit about the hard rule: legality means "after the move, my king is not attacked", so validate by simulating the move.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Add castling and en passant. (They need extra state, such as whether a piece has moved. Show where that state lives.)
- Undo and redo.

</details>

### 7.6 Cab Booking (Uber style)

**The question.** *Design a cab booking system.*

**Requirements to confirm**

- Riders request a trip with a pickup and drop location. Drivers are online or offline and have a location.
- The system matches the rider to a nearby available driver.
- A trip goes through states: requested, accepted, in progress, completed, cancelled.
- The fare is calculated at the end, based on distance and time.

**Questions worth asking:** How is a driver matched (nearest, highest rated)? What if the driver rejects or does not answer? Surge pricing? Different cab types?

<details><summary>Hint: the pain and the pattern</summary>

Three things that will change, three patterns. Matching rule: **Strategy** (`DriverMatchingStrategy`). Fare rule, including surge and cab types: **Strategy** (`FareStrategy`). The trip's lifecycle: **State**. Status updates to rider and driver apps: **Observer**. Entities: `Rider`, `Driver`, `Cab`, `Trip`, `Location`, and a `TripService` as the coordinator. The concurrency trap is the same as booking: a driver must not be assigned to two trips, so claiming a driver is an atomic step.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- The driver rejects. Re-match to the next best driver, excluding that one.
- Add surge pricing without editing the trip code.

</details>

### 7.7 In-Memory Key Value Store

**The question.** *Design an in-memory key value store with expiry.*

**Requirements to confirm**

- `put(key, value)`, `get(key)` and `delete(key)`.
- A put can carry a time to live. After it expires, `get` must behave as if the key was never there.
- Safe to use from many threads.

**Questions worth asking:** What happens when memory is full? Which value types? Does anything need to survive a restart? Is a background cleanup thread allowed?

<details><summary>Hint: the pain and the pattern</summary>

There are two ways to expire a key, and the usual answer is both. **Lazy expiry**: on `get`, check the deadline and delete the entry if it has passed. **Active expiry**: a background thread removes dead entries so memory does not fill with keys nobody reads. For the sweeper, keep a min heap (or `DelayQueue`) ordered by expiry time.

Store an `Entry` with the value and `expiresAt`, in a `ConcurrentHashMap<String, Entry>`. Pass a `Clock` interface into the store instead of calling `System.currentTimeMillis()` directly, so a test can move time forward without sleeping. Interviewers notice this. When memory is bounded, the eviction rule is a **Strategy** and you can reuse your LRU Cache from 7.1.

Two races to name. A key can expire between your check and your return, so use the map's atomic per key methods like `computeIfPresent`. And if a key gets a new TTL while the sweeper still holds the old deadline in its heap, the sweeper must re-read the entry's current deadline before deleting.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Transactions: `begin`, `commit`, `rollback`. (Command or Memento: record what to undo.)
- Snapshots to disk and loading them back.

</details>

### 7.8 Pub-Sub (message queue)

**The question.** *Design an in-process publish subscribe system.*

**Requirements to confirm**

- Publishers send messages to a named topic.
- Subscribers subscribe to topics. Every subscriber of a topic gets every message.
- A slow subscriber must not slow down the publisher or other subscribers.
- Each subscriber sees messages in the order they were published.

**Questions worth asking:** Is delivery at most once or at least once? Should messages be kept for replay? Should subscribers be able to form groups where only one member gets each message?

<details><summary>Hint: the pain and the pattern</summary>

This is **Observer** made real. The naive version calls each subscriber in a loop on the publisher's thread, so one slow subscriber stalls everyone. The fix is to give **each subscriber its own queue and worker thread** (`BlockingQueue` plus a consumer). The publisher only drops the message into every queue and returns. A slow subscriber now delays only itself, and a queue per subscriber preserves its ordering.

A topic holds its subscribers in a `CopyOnWriteArrayList`, since publishes are far more frequent than subscribes. Make messages immutable so sharing them between threads is safe. Queues need a bound, and the full queue policy is a **Strategy**: block the publisher, drop the oldest, or reject.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Retries, and a dead letter queue for messages that keep failing.
- Consumer groups: within a group each message goes to exactly one member.

</details>

### 7.9 Task Scheduler

**The question.** *Design a scheduler that runs tasks at a given time or repeatedly.*

**Requirements to confirm**

- `schedule(task, runAt)` for one run and a repeating variant (every N seconds).
- A task can be cancelled before it runs.
- Tasks run on a pool of worker threads. Two tasks due at the same moment both run.

**Questions worth asking:** Fixed rate (every 10s on the clock) or fixed delay (10s after the last one finished)? What if the process was busy and a task is late? Should schedules survive a restart?

<details><summary>Hint: the pain and the pattern</summary>

Keep tasks in a **priority queue ordered by next run time**. One **dispatcher thread** waits until the earliest task is due, then hands it to a worker pool. The dispatcher only dispatches. If it ran tasks itself, one long task would delay everything behind it.

The classic bug is the missed wake up. The dispatcher is sleeping until 10:00, and someone schedules a task for 09:00. You must wake the dispatcher when a new task becomes the earliest (`wait` with a timeout and `notify`, or use `DelayQueue`). A repeating task, after it runs, computes its next time and goes back into the queue. Cancel by setting a flag that is checked just before running, which is cheaper than removing from the middle of a heap.

Worth saying out loud: Java already has `ScheduledThreadPoolExecutor`. In an interview you build the idea of it, and you show you know the real one exists.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Cron style schedules.
- Retry with backoff when a task throws. (Strategy for the backoff rule.)

</details>

### 7.10 Hotel Booking

**The question.** *Design a hotel room booking system.*

**Requirements to confirm**

- A hotel has rooms of types (single, double, suite) with prices.
- A guest searches availability for a date range and room type, then books.
- A room can never be booked for overlapping nights.
- A booking can be cancelled.

**Questions worth asking:** Does the guest book a type or a specific room? Is overbooking allowed? Do prices change by season or weekend? How is payment handled?

<details><summary>Hint: the pain and the pattern</summary>

Same overlap idea as the meeting room, but over nights. Use a half open range `[checkIn, checkOut)` so the checkout day is free for the next guest.

Pricing will change (weekends, seasons, discounts): **Strategy**, or **Decorator** when several adjustments stack. A booking has a lifecycle: pending, confirmed, checked in, cancelled. That is **State**, and it decides which actions are legal (you cannot cancel after checkout).

The concurrency trap is two guests booking the last room of a type. Checking availability and creating the booking must be one atomic step: lock per room, or per room type if guests book by type. Many designs also add a temporary hold with an expiry while the guest pays, which is the same idea as seat locking in BookMyShow.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Cancellation fees that depend on how close the date is. (Strategy.)
- Booking several rooms in one request, all or none.

</details>

### 7.11 Food Delivery

**The question.** *Design a food ordering and delivery app, like Swiggy or Zomato.*

**Requirements to confirm**

- Restaurants have menus. A customer builds a cart from one restaurant and places an order.
- The order moves through stages until delivered. The customer can see the current stage.
- A delivery partner is assigned to each order.

**Questions worth asking:** Can a restaurant reject an order? What if no partner is free? Coupons and delivery fees? Payment failure?

<details><summary>Hint: the pain and the pattern</summary>

The order is a **State** machine: placed, accepted, preparing, picked up, delivered, plus cancelled. The states decide what is legal (cancel is fine before pickup, not after). Partner assignment is a policy: **Strategy**, such as nearest free partner. Tell the customer, restaurant and partner about each change with **Observer**. Fees and coupons that stack on a price suit **Decorator** or a chain of price rules.

Model **Cart** and **Order** as different things. An order is a snapshot of items and prices at the moment of placing. If it pointed at live menu prices, a price change would silently change an order that was already paid for.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- The restaurant does not accept within 3 minutes: auto cancel and refund.
- The partner drops out after pickup: reassign.

</details>

### 7.12 Chat Application

**The question.** *Design a chat app with one to one and group chats.*

**Requirements to confirm**

- A user sends a message to another user or to a group.
- Everyone in the chat receives it. Each chat keeps its history.
- Users have an online or offline status. Messages sent to an offline user are delivered when they return.
- Messages show sent, delivered and read.

**Questions worth asking:** Maximum group size? Can people leave and join? Media messages? Can a message be deleted?

<details><summary>Hint: the pain and the pattern</summary>

Entities: `User`, `Message`, and `Chat` with one to one and group variants sharing a base. The chat acts as a **Mediator**: users never hold references to each other, they send to the chat and the chat delivers to participants (Observer works the same way here).

Delivery status is **per recipient**, not per message, because in a group of ten the message can be read by three people and delivered to seven. Keep a status map from user to status. Order messages in a chat by a **sequence number** assigned under the chat's lock, not by timestamps, which can tie or go backwards between machines. For offline users keep a pending queue and flush it on reconnect.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Different message types: text, image, file. (Factory, or a small class hierarchy.)
- Delete for me versus delete for everyone.

</details>

### 7.13 Stock Exchange (order book)

**The question.** *Design the matching engine of a simple stock exchange.*

**Requirements to confirm**

- Users place buy and sell limit orders for a symbol with a price and a quantity.
- A buy and a sell match when the buy price is at least the sell price.
- Best price first, and for equal prices the earlier order first (price time priority).
- Orders can fill partly, and can be cancelled.

**Questions worth asking:** Market orders as well? At what price does a trade happen? Do we check the user's balance first?

<details><summary>Hint: the pain and the pattern</summary>

Each symbol has an **order book**: buys in a max heap by price then arrival time, sells in a min heap by price then arrival time (`PriorityQueue` with a comparator). When a new order arrives, loop: while it crosses the best opposite order, create a trade at the **resting order's price**, reduce both quantities, and remove whichever is filled. Whatever is left rests in the book.

Order types (limit, market) can be subclasses or a **Strategy** for the matching rule. Trade notifications go out through **Observer**. For concurrency, matching for one symbol must be strictly sequential, so use one lock or one thread per symbol, and let different symbols run in parallel.

Never use `double` for prices. Use integer ticks or `BigDecimal`. For cancel, the simple approach is lazy: mark the order cancelled and skip it when it reaches the top of the heap.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Market orders and stop loss orders.
- Modifying an order: why does changing the price lose its place in the queue?

</details>

### 7.14 Digital Wallet

**The question.** *Design a digital wallet, like Paytm or PhonePe.*

**Requirements to confirm**

- Each user has a wallet with a balance.
- Add money from a bank or card, and transfer to another user.
- A balance can never go negative.
- A transfer is all or nothing. Users can see their transaction history.

**Questions worth asking:** Refunds? Daily limits? What if the same request arrives twice?

<details><summary>Hint: the pain and the pattern</summary>

Three traps carry this problem. **Atomic transfer**: the debit and the credit must happen as one unit. **Deadlock**: if A sends to B while B sends to A, two threads each hold one lock and wait for the other. Fix it by always locking the two wallets in a fixed order, such as by wallet id. **Idempotency**: if the app retries after a timeout, the money must not move twice. Every request carries a unique id, and the wallet remembers which ids it has already processed.

Store money as integer minor units (paise) or `BigDecimal`. Keep a **ledger**: every change is an append only transaction record, and the balance is the sum, or a cached copy of it. A transaction has a status (pending, success, failed), which is **State**. The payment source (bank, card, UPI) is a **Strategy** or **Adapter** behind one interface.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Limits and fraud checks before a transfer. (A Chain of Responsibility of rule checks.)
- Refunds and reversals, without editing past records.

</details>

### 7.15 CricInfo

**The question.** *Design a live cricket scoring system, like CricInfo.*

**Requirements to confirm**

- A match is between two teams of players, in a format (T20, ODI) that sets the overs.
- Scorers record the match ball by ball: runs, wickets, extras.
- Viewers see a live scoreboard and commentary.
- Scorecards show each batter's and bowler's figures.

**Questions worth asking:** Do we model rain rules? Do we keep player career stats?

<details><summary>Hint: the pain and the pattern</summary>

The unit of the whole design is a **ball event** (who bowled, who faced, runs, extras, wicket). The scoreboard is not stored separately. It is **derived by applying events** in order, so you can rebuild it by replaying them. Viewers subscribe to updates: **Observer**. The match format (overs, powerplay) is a **Strategy**.

The trap is extras. A wide or no ball adds a run but is **not a legal delivery**, so it must not count toward the six balls of the over.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Career statistics per player across matches.
- Undo the last ball when the scorer made a mistake.

</details>

### 7.16 Course Registration System

**The question.** *Design a course registration system for a university.*

**Requirements to confirm**

- Courses have a capacity, a time slot and prerequisites.
- Students register for and drop courses.
- A student cannot register for two courses at the same time, or without the prerequisites.
- When a course is full, students join a waitlist.

**Questions worth asking:** A credit limit per student? What happens when a seat opens up?

<details><summary>Hint: the pain and the pattern</summary>

Registration is a list of rules that all must pass: prerequisites met, time free, credits within limit, seat available. Make each rule an object and run them in order (**Chain of Responsibility** or a list of **Strategy** rules). Then adding a rule changes nothing else. Checking capacity and enrolling must be **one atomic step per course**, or the last seat is sold twice. The waitlist is a queue. When someone drops, promote the first waiting student and notify them (**Observer**).

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Swap one course for another, all or nothing.
- Priority registration for final year students.

</details>

### 7.17 Online Shopping (like Amazon)

**The question.** *Design an online shopping system.*

**Requirements to confirm**

- A catalog of products in categories, with search.
- A cart, then checkout creates an order and takes payment.
- Stock decreases on purchase, and an order moves through statuses.
- Users see their order history.

**Questions worth asking:** Several sellers? Returns? Coupons?

<details><summary>Hint: the pain and the pattern</summary>

Keep **Cart** and **Order** separate. An order is a snapshot of items and prices at checkout, so a later price change cannot change a paid order. Payment methods are a **Strategy**. Order status is **State**. Coupons and fees are stacked price rules (**Decorator** or a chain).

The concurrency trap is **overselling the last item**: two buyers both see stock 1. Decrement stock atomically at checkout (lock per product, or a compare and set), and fail the second buyer cleanly.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- Hold stock for a few minutes while the user pays, then release it.
- Returns and refunds.

</details>

### 7.18 Music Streaming (like Spotify)

**The question.** *Design a music streaming service.*

**Requirements to confirm**

- Songs belong to albums and artists. Users search the catalog.
- Users create playlists and add or remove songs.
- A player supports play, pause, next and previous over a queue.
- Free users and premium users have different rules (ads, skip limits).

**Questions worth asking:** Shuffle and repeat? Offline downloads? Shared playlists?

<details><summary>Hint: the pain and the pattern</summary>

The player is a **State** machine: stopped, playing, paused. Play order is a **Strategy** (in order, shuffle, repeat one) behind an iterator over the queue. Free versus premium rules are another **Strategy**, so the player does not contain `if (user.isPremium())`. "Now playing" updates for other screens go through **Observer**.

</details>

<details><summary>Follow-ups you might get (expect one or two)</summary>

- A shared playlist that several users edit.
- A "recently played" list limited to the last 50 songs. (Reuse LRU.)

</details>

### 7.19 Concurrency drills

These nine come from the concurrency list in the awesome-low-level-design repo. They are not design problems. Each is a short coding exercise on one idea, 30 to 45 minutes each, and they make the Level 3 designs feel far easier because the locking is already routine.

| Drill | What it tests | The tool to reach for |
| --- | --- | --- |
| Print FooBar alternately | Two threads taking strict turns | Two semaphores, or `wait` and `notify` |
| Print Zero Even Odd | Three threads in a fixed pattern (0, 1, 0, 2, 0, 3...) | Three semaphores handing the turn on |
| Fizz Buzz multithreaded | Four threads, each printing its own case | A shared counter and a condition |
| Building H2O | Releasing exactly 2 H and 1 O together | Semaphores plus a `CyclicBarrier` |
| Thread safe cache with TTL | Expiry plus concurrent access | Same as 7.7 |
| Concurrent HashMap | Less contention than one big lock | Lock striping: an array of buckets, each with its own lock |
| Thread safe blocking queue | The producer consumer buffer | `ReentrantLock` with `notFull` and `notEmpty` conditions |
| Concurrent Bloom filter | Many threads setting bits | `AtomicLongArray` and compare and set, no locks |
| Multi threaded merge sort | Splitting work across threads | `ForkJoinPool` with a size cutoff for sorting sequentially |

Two rules for all of them. Always wait on a condition in a `while` loop, not an `if`, because a thread can wake up when the condition is still false. And say out loud what is shared, who touches it, and the smallest step that must be atomic.

## 8. Follow-up questions interviewers ask on any design

After you present a design, expect questions that have nothing to do with the specific problem. These come up almost every time, so have short answers ready. Cover the answer, say yours aloud, then open the toggle.

### SOLID in one table

Interviewers often ask for these by name. Know the one line and one example for each.

| Letter | Principle | One line | Example |
| --- | --- | --- | --- |
| S | Single Responsibility | A class has one reason to change | `Game` coordinates, `Board` stores, `WinningRule` decides. Not one class doing all three. |
| O | Open/Closed | Add behavior by adding a class, not by editing old ones | New win rule is a new `WinningRule`, `Game` is untouched |
| L | Liskov Substitution | A subclass must work anywhere its parent is expected | A `Penguin` that throws from `fly()` breaks code expecting any `Bird` to fly, so do not make it extend a flying bird |
| I | Interface Segregation | Many small interfaces beat one fat one | `Flyer` and `Swimmer`, not one `Animal` interface with both methods forced on everyone |
| D | Dependency Inversion | Depend on interfaces, not concrete classes | `Game` holds a `WinningRule`, not a `FullLineRule` |

### Questions and model answers

<details><summary>1. How do you decide whether something is a class or just a field?</summary>

It is a class if it has its own behavior, or several fields that belong together, or is likely to have variants. A player's name is a field. A `Cell` is a class in Sudoku (value plus locked flag) but not in Tic Tac Toe (just empty or a symbol). Start simple and promote a field to a class when it earns it.

</details>

<details><summary>2. Why did you make this an interface, and that one not?</summary>

I put an interface where I expect more than one implementation or where the rule is likely to change, such as the winning rule or the fee calculation. I did not add interfaces for things with one obvious form, such as `Player`, because it adds files and indirection with no benefit. I can add one the day a second variant appears.

</details>

<details><summary>3. How would you test this design?</summary>

Because dependencies come in through the constructor and sit behind interfaces, I can replace them with fakes. A `Dice` that returns a fixed sequence makes Snake and Ladder deterministic. An in-memory repository replaces the database. Each class is tested alone (board placement, a single win rule), then one test plays a whole game through the coordinator.

</details>

<details><summary>4. How would you make it thread safe?</summary>

First find the shared mutable state. Then find the smallest step that must be atomic (check and update together) and protect only that, with `synchronized`, a `ReentrantLock`, or concurrent classes like `ConcurrentHashMap` and `AtomicInteger`. Prefer immutable objects where possible, since they need no locks. Lock as narrowly as you can (per game or per seat, not one global lock), and always take multiple locks in the same order to avoid deadlock.

</details>

<details><summary>5. Exceptions or return codes for invalid input?</summary>

I validate at the boundary and throw a clear exception for programmer errors and truly invalid requests (`IllegalArgumentException` for a bad argument, `IllegalStateException` for a call in the wrong state), and make sure a rejected operation leaves state unchanged. For an expected outcome that is part of normal flow, such as "cannot book, sold out", a result object or enum is cleaner than an exception.

</details>

<details><summary>6. How would you store this in a database?</summary>

Add a `Repository` interface (`save`, `findById`) for each entity that needs storing, with an in-memory implementation now. The domain classes do not know about the database, so swapping to SQL is one new class that implements the interface. That is Dependency Inversion in practice.

</details>

<details><summary>7. Why not just use inheritance here?</summary>

Inheritance ties the child to the parent's internals and gives you only one parent. Composition (holding an interface in a field) lets you swap behavior at runtime and combine behaviors freely. I use inheritance only for a true is-a relationship with shared state, like chess pieces, and composition otherwise.

</details>

<details><summary>8. What is wrong with a Singleton?</summary>

It is global state: hard to test because you cannot swap it, it hides dependencies, and it needs care under multiple threads. I use it only when there truly must be one instance, such as a logger. Otherwise I create one object and pass it where needed, which gives the same single instance without the downsides.

</details>

<details><summary>9. How do you avoid a God class?</summary>

If a class has many unrelated methods, or I need to scroll to read it, or every new feature edits it, it is doing too much. I ask: what are the separate reasons this class would change? Each reason becomes its own class, and the original just coordinates by delegating.

</details>

<details><summary>10. Why make objects immutable?</summary>

An object that cannot change after construction cannot be left half updated, is safe to share between threads without locks, and is simpler to reason about. Value objects such as `Move`, `Money` and `Location` should be immutable, and records in Java 16+ make this one line.

</details>

<details><summary>11. How does it scale to millions of users?</summary>

This is the boundary with system design, so answer briefly. In-memory state moves to a database or cache, the service is stateless so you can run many copies behind a load balancer, and shared counters or locks move to a shared store. Say that you designed the class level here and would take the scaling conversation in a system design round. Do not try to redesign the whole thing.

</details>

<details><summary>12. What trade off did you make, and what would you do with more time?</summary>

Name one real one. Example: "I kept everything in memory and single threaded to keep the model clear. With more time I would add locking around `makeMove`, a repository for persistence, and tests for the winning rule." Naming your own gaps calmly is a strong signal.

</details>

<details><summary>13. A new requirement arrives. Walk me through what changes.</summary>

Name the exact class, and show that it is a new class or one small edit. Good: "A new payment method is one new class implementing `PaymentStrategy`. Nothing existing changes." Bad: "I would add another `else if` to `checkout`." This is the single most important skill in the round.

</details>

<details><summary>14. Find the weak spots in your own design.</summary>

Check for: a class with too many jobs, an `if` or `switch` on a type that should be polymorphism, public fields, a method that takes six parameters, two classes that know each other's internals, and state you can put into an invalid combination. Pointing these out yourself, with the fix, shows maturity.

</details>

## 9. How to practice each problem

You have only done DSA, where you read a solution if you are stuck. LLD works the other way around: **you learn the most from the attempt you get wrong**. This loop is what makes a problem count.

### Your first session, starting today with Tic Tac Toe

Read only sections 1 and 2 first. Then **do not read section 3**. Open an editor, set a 45 minute timer, and attempt Tic Tac Toe blind using the 7 steps. Only after the timer ends, read section 3 and compare. The gaps you find are exactly what you came to learn. Then redo it from scratch the next day.

### The loop, for every problem

| Step | What you do | Time |
| --- | --- | --- |
| 1. Blind attempt | Timer on. Write requirements, entities, relationships and the main flow as comments, then code. No peeking at hints. | 45 min |
| 2. Make it run | Write a `main` that plays a scenario. If it does not compile or run, the attempt is not finished. | 10 min |
| 3. Self review | Go through the checklist below and fix what you find. | 10 min |
| 4. Compare | Open the hints and follow-ups. Write down what you missed. | 15 min |
| 5. Get a review | Paste your design and code into the chat and ask for a review (format below). | 10 min |
| 6. Redo cold | Three days later, redo the same problem from scratch in 30 minutes. A week later, once more. | 30 min |

Step 6 is the one people skip and the one that matters most. A design you can reproduce from a blank page in 30 minutes is a design you will produce in an interview.

### Self review checklist

This maps to the seven things the interviewer scores (section 1). Tick each one honestly.

- [ ] I wrote down requirements and scope **before** coding.
- [ ] Every class has one job, and I can say it in one sentence.
- [ ] Fields are `private`. Objects cannot be created in an invalid state.
- [ ] There is no `if/else` or `switch` on a type that could be polymorphism.
- [ ] I put an interface where change is likely, and nowhere else.
- [ ] A rejected operation leaves state unchanged.
- [ ] My `main` runs a real scenario, including a failure case.
- [ ] I can name the exact class that changes for each likely follow-up.
- [ ] I know where a lock would go if two threads used this.

### What to send for a review

Paste your work into the chat in this shape (Java comment blocks are fine, it keeps everything in one message):

```java
// PROBLEM: Tic Tac Toe
// TIME TAKEN: 50 min

// REQUIREMENTS I ASSUMED
// - ...

// CLASSES AND RELATIONSHIPS
// Game has Board, 2 Players, WinningRule
// ...

// MAIN FLOW
// game.makeMove(player, row, col) -> GameStatus

// CODE
// (your classes here)

// WHAT I AM UNSURE ABOUT
// - Should Cell be a class?
```

I will review it on structure, naming, extensibility, bugs and edge cases, give you a rating out of 10 with the main reasons, and list the specific changes that would raise it. Then you redo the weak part and send it again. That exercise, review, iterate cycle is the fastest way through this plan.

### Keep a pattern log

After each problem write one line: **the pain, then the pattern**. For example: "Vending machine: behavior depends on status, so State." Reread the log before interviews. It trains you to recognize pain, which is the actual skill. Naming a pattern without naming the pain it fixes is the most common way candidates sound like they memorized things.

## 10. One page revision sheet

Read this in the 15 minutes before an interview. Everything else in the doc is where these lines come from.

### The method

1. **Clarify** (5 min). Ask who uses it, the 3 to 5 core actions, what can vary, the failure cases. Say the scope back.
2. **Entities** (3 min). Underline nouns, they are classes. Fixed sets are enums. Verbs are methods.
3. **Relationships** (5 min). Has-a is a field, is-a is `extends` or `implements`. Note the counts.
4. **Main flow** (5 min). Write the few methods the outside world calls. One coordinator class.
5. **Spot the change** (4 min). "If they say add another X, what do I edit?" If it is an `if/else`, put an interface there.
6. **Code** (15 min). Enums, small classes, interfaces, entities, coordinator, then a `main` that runs.
7. **Extend and stress** (8 min). Add the follow-up live. Edge cases. Where a lock goes.

### The first two minutes, as a script

> "Before I design, let me confirm the scope. Who uses this, and what are the core actions? I will assume in memory storage, no UI, single threaded first, and I will talk about thread safety at the end. What should I treat as most likely to change?"

Then write the requirements as a short list and read them back.

### Pain to pattern

| The pain you notice | Pattern |
| --- | --- |
| An `if/else` choosing *how* to compute something | Strategy |
| Behavior changes depending on status or stage | State |
| Many things must react when one thing happens | Observer |
| The class to create depends on a runtime value | Factory |
| A constructor with many optional parameters | Builder |
| Optional add-ons in any combination | Decorator |
| Actions must be stored, queued or undone | Command |
| A request passes through several possible handlers | Chain of Responsibility |
| Same skeleton, a few steps differ | Template Method |
| A tree where items and groups are treated alike | Composite |
| An existing class has the wrong interface | Adapter |
| Exactly one instance must exist | Singleton |

Always say the pain first, then the pattern.

### Java reminders

- `static`: one copy on the class, no `this`. `final`: cannot be reassigned, overridden or extended. `abstract`: unfinished on purpose.
- Interface for a capability (can do), abstract class for shared state (is a kind of). A class extends one, implements many.
- Overload is picked at compile time, override at run time. Fields and static methods follow the declared type.
- Override `equals` and `hashCode` together. Compare objects with `equals`, not `==`.
- Fields `private`, make objects valid in the constructor, prefer immutable value objects (records).

### Concurrency in one breath

"The shared state is X. The step that must be atomic is check-then-update. I would protect just that step with a lock on the smallest object that makes sense, take multiple locks in a fixed order, and use concurrent classes for simple counters and maps."

### Red flags that cost points

- Coding in the first minute, before any questions.
- One giant class that does everything.
- A `switch` or `if` chain on a type that should be a class hierarchy or interface.
- Public fields, or setters for everything.
- Naming patterns without naming the pain.
- Adding five patterns to a problem that needed none.
- No `main`, or a `main` that never ran.
- Going silent. Narrate your reasoning, including the trade offs.

### The closing line

"The coordinator only orchestrates. Rules that may change sit behind interfaces, so the next requirement is a new class. Rejected operations leave state unchanged. With more time I would add locking, a repository for persistence, and tests for the rules."

## 11. Progress tracker

Pick a status as you go and fill in the score and the pain to pattern line after each review. A problem only counts as done at **Redone cold**, which means you reproduced the design from a blank page in about 30 minutes.

<div class="widget" data-widget="tracker"></div>

When the core 18 say Redone cold, do two full mock rounds on problems you have not seen (Online Auction, Railway Ticket Booking, Social Feed, a Coupon and Discount Engine, Log Aggregator are good candidates), 45 minutes each, and send them for review. The extension set (19 to 28) is worth finishing if your interview is more than a month away.

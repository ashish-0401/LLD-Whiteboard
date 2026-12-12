A design pattern is a named fix for a problem you will hit anyway, so memorize the problem and the fix becomes almost obvious. Every section below follows the same four beats: **Pain** (the ugly code you would write without it), **Fix** (the clean version), **Tell** (the words in an interview that point to it) and **Trap** (the usual mistake).

## Start here: the three ideas behind every pattern

1. **Open/Closed:** add behavior by adding a new class, never by editing an old one. Any `if/else` or `switch` on a type is a violation waiting to hurt you.
2. **Program to an interface:** callers hold a `Payment`, not a `CreditCardPayment`. Then you can swap the concrete class without touching the caller.
3. **Composition over inheritance:** "has-a" beats "is-a". Most patterns are literally *put an interface in a field and delegate to it*.

The shortcut for picking a pattern: ask **what varies?**

| What varies | Pattern |
| --- | --- |
| The algorithm (how to compute or do something) | Strategy |
| Behavior, because the object moved to a new status | State |
| Who needs to hear about a change | Observer |
| Which concrete class to create | Factory |
| Which optional extras are stacked on | Decorator |
| An action you want to store, queue or undo | Command |
| Which handler deals with a request | Chain of Responsibility |
| The shape of the incoming interface | Adapter |
| Too many fields in a constructor | Builder |
| You need exactly one instance | Singleton |

## 1. Strategy: swap the algorithm

Strategy lets you pick *how* something is done at runtime by handing the object a different implementation of one interface.

**Pain.** Checkout decides how to pay with an `if/else` chain. Adding PayPal means editing `Checkout` and retesting everything that was already working.

```java
class Checkout {
    void pay(String type, double amt) {
        if (type.equals("CARD")) { /* card logic */ }
        else if (type.equals("UPI")) { /* upi logic */ }
        else if (type.equals("WALLET")) { /* wallet logic */ }
    }
}
```

**Fix.** Each branch becomes its own class behind one interface. `Checkout` stops knowing the details and just calls the interface.

```java
interface PaymentStrategy { void pay(double amt); }

class CardPayment implements PaymentStrategy {
    public void pay(double amt) { /* card logic */ }
}
class UpiPayment implements PaymentStrategy {
    public void pay(double amt) { /* upi logic */ }
}

class Checkout {
    private PaymentStrategy strategy;
    Checkout(PaymentStrategy s) { this.strategy = s; }
    void pay(double amt) { strategy.pay(amt); }
}

new Checkout(new UpiPayment()).pay(499);
```

```
Checkout --has-a--> <<PaymentStrategy>>
                      ^      ^      ^
                   Card    Upi   Wallet
```

**Tell.** "Different ways of doing the same thing": pricing rules, discount types, shipping cost, parking fee, routing, sorting.

**Trap.** If the *object itself* switches the behavior as its status changes, that is State, not Strategy. In Strategy the caller picks and it usually stays put.

**One line to remember:** Strategy = replace an `if/else` on *how* with an interface.

## 2. Observer: tell everyone who cares, without knowing who they are

Observer lets one object announce a change to any number of listeners, without importing or even knowing about them.

**Pain.** An order gets shipped, and now the `Order` class has to call the email service, the SMS service, the analytics service and the warehouse. Every new listener means editing `Order`.

```java
class Order {
    void markShipped() {
        status = SHIPPED;
        emailService.send(this);
        smsService.send(this);
        analytics.track(this);   // next week: push notification, edit again
    }
}
```

**Fix.** The order keeps a *list* of anything that said "tell me". It loops through the list and calls one method. Who is in the list is not its problem.

```java
interface OrderObserver { void update(Order o); }

class Order {
    private final List<OrderObserver> observers = new ArrayList<>();
    void subscribe(OrderObserver o)   { observers.add(o); }
    void unsubscribe(OrderObserver o) { observers.remove(o); }

    void markShipped() {
        status = SHIPPED;
        for (OrderObserver o : observers) o.update(this);
    }
}

class EmailNotifier implements OrderObserver {
    public void update(Order o) { /* send email */ }
}

order.subscribe(new EmailNotifier());
order.subscribe(new SmsNotifier());
```

```
Order (Subject) --notifies--> <<OrderObserver>>
  subscribe()                      ^        ^        ^
  unsubscribe()                 Email     Sms    Analytics
  notifyAll()
```

**Tell.** "When X happens, Y and Z should react": notifications, stock price alerts, event systems, a UI reacting to data, a cricket score feed.

**Trap.** Three classic bugs interviewers poke at:

- Forgetting to unsubscribe leaves dead listeners in memory.
- One observer throwing an exception can stop the rest from being notified.
- Modifying the list while looping over it throws `ConcurrentModificationException`. Loop over a copy.

**Push vs pull:** push sends the data in `update(data)`. Pull sends only the subject, and observers call `subject.getX()` for what they want. Push is simpler, pull is more flexible.

**One line to remember:** Observer = a subject with a list of subscribers and a `for` loop.

## 3. State: the object changes behavior when its status changes

State moves the logic for each status into its own class, so the object behaves like a different thing depending on which state object it currently holds.

**Pain.** A vending machine has statuses (idle, coin inserted, dispensing). Every method starts with a `switch` on the status, and every new status touches every method.

```java
class VendingMachine {
    String state = "IDLE";
    void insertCoin() {
        if (state.equals("IDLE")) state = "HAS_COIN";
        else if (state.equals("HAS_COIN")) print("already paid");
        else if (state.equals("DISPENSING")) print("wait");
    }
    void pressButton() { /* same if/else ladder again */ }
}
```

**Fix.** One class per state. Each class knows what every action means *in that state* and which state comes next. The machine just forwards the call.

```java
interface State {
    void insertCoin(VendingMachine m);
    void pressButton(VendingMachine m);
}

class IdleState implements State {
    public void insertCoin(VendingMachine m) { m.setState(new HasCoinState()); }
    public void pressButton(VendingMachine m) { print("insert coin first"); }
}
class HasCoinState implements State {
    public void insertCoin(VendingMachine m) { print("already paid"); }
    public void pressButton(VendingMachine m) { m.setState(new DispensingState()); }
}

class VendingMachine {
    private State state = new IdleState();
    void setState(State s) { this.state = s; }
    void insertCoin()  { state.insertCoin(this); }
    void pressButton() { state.pressButton(this); }
}
```

```
Idle --insertCoin--> HasCoin --pressButton--> Dispensing --done--> Idle
```

**Tell.** Anything with a lifecycle: vending machine, ATM, elevator, order (placed, packed, shipped, delivered), traffic light, media player, document (draft, review, published).

**Trap.** State and Strategy have the *same class diagram*. The difference is who switches:

- **Strategy:** the client chooses once. Strategies do not know about each other.
- **State:** the states themselves trigger transitions, usually to a sibling state.

**One line to remember:** State = replace a `switch` on *status* with one class per status.

## 4. Factory family: keep `new` in one place

Three related ideas that people blur together. Learn them in this order, since each one builds on the last.

**Pain.** `new` calls for concrete classes are scattered across the code, each wrapped in a type check. Adding a new vehicle means hunting down every `if`.

```java
if (type.equals("CAR"))        v = new Car();
else if (type.equals("BIKE"))  v = new Bike();
else if (type.equals("TRUCK")) v = new Truck();   // copy pasted in 6 places
```

### 4a. Simple Factory (not in the GoF book, but what most interviews mean)

One class owns the creation `if/else`. Everyone else asks it.

```java
class VehicleFactory {
    static Vehicle create(String type) {
        switch (type) {
            case "CAR":  return new Car();
            case "BIKE": return new Bike();
            default: throw new IllegalArgumentException(type);
        }
    }
}
Vehicle v = VehicleFactory.create("CAR");   // caller only sees Vehicle
```

The `switch` still exists, but now it lives in exactly one place. Good enough for most LLD rounds.

### 4b. Factory Method: let subclasses decide

A parent class has a skeleton that needs *some* product, and leaves the `new` to subclasses.

```java
abstract class NotificationService {
    abstract Notification create();           // the factory method
    void notifyUser(String msg) {
        Notification n = create();
        n.send(msg);
    }
}
class EmailService extends NotificationService {
    Notification create() { return new EmailNotification(); }
}
class SmsService extends NotificationService {
    Notification create() { return new SmsNotification(); }
}
```

Use it when the creating class is itself part of a hierarchy. Otherwise Simple Factory is less ceremony.

### 4c. Abstract Factory: create a matching *family*

When products must go together (a dark button with a dark checkbox, never a dark button with a light checkbox), you need a factory *of factories*.

```java
interface UiFactory {
    Button createButton();
    Checkbox createCheckbox();
}
class DarkUiFactory implements UiFactory {
    public Button createButton()     { return new DarkButton(); }
    public Checkbox createCheckbox() { return new DarkCheckbox(); }
}
class LightUiFactory implements UiFactory { /* light versions */ }

UiFactory f = isDark ? new DarkUiFactory() : new LightUiFactory();
Button b = f.createButton();       // guaranteed to match f.createCheckbox()
```

| Variant | Creates | Choose it when |
| --- | --- | --- |
| Simple Factory | One product, picked by a parameter | You just want `new` out of the caller |
| Factory Method | One product, picked by a subclass | Parent has the workflow, children pick the product |
| Abstract Factory | A family of related products | Products must be consistent with each other |

**Tell.** "Type decided at runtime", "support multiple payment types / vehicle types / themes / databases".

**Trap.** Do not build an Abstract Factory when you have one product type. Overengineering is a negative signal in interviews.

**One line to remember:** Factory = callers ask for *what*, never write `new ConcreteClass()`.

## 5. Singleton: exactly one instance

**Pain.** Two copies of something that must be shared (a config, a connection pool, a logger) cause real bugs: two pools each thinking they own the connection limit, two loggers overwriting one file.

**Fix.** Make the constructor private so nobody can call `new`, and expose one static accessor that always returns the same object. The only hard part is doing it *thread-safely*.

**Version 1: eager.** Create it at class load. Simple and automatically thread-safe, but built even if never used.

```java
class Config {
    private static final Config INSTANCE = new Config();
    private Config() {}
    static Config getInstance() { return INSTANCE; }
}
```

**Version 2: double-checked locking.** Lazy and fast. The `volatile` is not optional: without it another thread can see a half-built object.

```java
class Config {
    private static volatile Config instance;
    private Config() {}
    static Config getInstance() {
        if (instance == null) {                    // 1st check, no lock (fast path)
            synchronized (Config.class) {
                if (instance == null) {            // 2nd check, inside lock
                    instance = new Config();
                }
            }
        }
        return instance;
    }
}
```

**Version 3: holder idiom.** Lazy, thread-safe, no locks written by you. The JVM only loads the inner class on first use.

```java
class Config {
    private Config() {}
    private static class Holder { static final Config INSTANCE = new Config(); }
    static Config getInstance() { return Holder.INSTANCE; }
}
```

**Version 4: enum.** The shortest, and it survives reflection and serialization attacks.

```java
enum Config { INSTANCE; /* fields and methods here */ }
```

**Tell.** "Only one X in the system": logger, config, DB pool, cache manager, ID generator.

**Trap.** Interviewers ask three follow-ups. Know the answers.

- *Why `volatile`?* Prevents instruction reordering so no thread sees a partially constructed object.
- *What breaks it?* Reflection (calls the private constructor) and serialization (creates a copy on deserialize). Enum is immune to both.
- *Why do people dislike it?* It is global state, so it is hard to test and hides dependencies. In a real codebase, dependency injection of a single shared instance is usually better.

**One line to remember:** Singleton = private constructor + static getter + thread safety.

## 6. Builder: build a complicated object step by step

**Pain.** A class with many fields, most optional. You end up with a constructor nobody can read, or a pile of overloads.

```java
new Pizza("large", true, false, true, false, null, 2);   // which boolean is cheese again?
```

The other bad option is a no-arg constructor plus setters, but then the object exists half-built and can be mutated after.

**Fix.** A separate `Builder` collects the values by name, then `build()` creates the finished object in one shot.

```java
class Pizza {
    private final String size;          // required
    private final boolean cheese;       // optional
    private final boolean olives;       // optional
    private final int extraToppings;    // optional

    private Pizza(Builder b) {
        this.size = b.size;
        this.cheese = b.cheese;
        this.olives = b.olives;
        this.extraToppings = b.extraToppings;
    }

    static class Builder {
        private final String size;
        private boolean cheese;
        private boolean olives;
        private int extraToppings;

        Builder(String size) { this.size = size; }
        Builder cheese(boolean v)    { this.cheese = v; return this; }
        Builder olives(boolean v)    { this.olives = v; return this; }
        Builder extra(int n)         { this.extraToppings = n; return this; }
        Pizza build() { return new Pizza(this); }
    }
}

Pizza p = new Pizza.Builder("large").cheese(true).extra(2).build();
```

Three details that matter: the outer constructor is `private`, fields are `final` (so the object is immutable), and each setter `return this` so calls chain.

**Tell.** "Object with many optional parameters": HTTP request, SQL query, user profile, meal order, report config, email message.

**Trap.** Builder is about *construction readability*. Factory is about *which class*. If someone asks "Builder vs Factory": Factory picks the type, Builder assembles one object's parts. Also validate required fields inside `build()`, not in the setters.

**One line to remember:** Builder = named, chainable steps ending in `build()`.

## 7. Decorator: stack extras by wrapping

**Pain.** A coffee shop sells coffee with optional milk, sugar, whip and caramel, in any combination. With inheritance you need `MilkCoffee`, `MilkSugarCoffee`, `MilkSugarWhipCoffee`... 4 add-ons already means 16 classes, and the count doubles with every new one.

**Fix.** Make each add-on a class that *wraps* a coffee and implements the same interface. It delegates to what it wraps, then adds its own bit. You stack as many wrappers as you like at runtime.

```java
interface Coffee {
    double cost();
    String description();
}

class Espresso implements Coffee {
    public double cost() { return 100; }
    public String description() { return "Espresso"; }
}

abstract class CoffeeDecorator implements Coffee {
    protected final Coffee inner;               // the thing being wrapped
    CoffeeDecorator(Coffee inner) { this.inner = inner; }
}

class Milk extends CoffeeDecorator {
    Milk(Coffee c) { super(c); }
    public double cost() { return inner.cost() + 20; }
    public String description() { return inner.description() + ", Milk"; }
}
class Caramel extends CoffeeDecorator {
    Caramel(Coffee c) { super(c); }
    public double cost() { return inner.cost() + 35; }
    public String description() { return inner.description() + ", Caramel"; }
}

Coffee order = new Caramel(new Milk(new Espresso()));
order.cost();          // 155
order.description();   // "Espresso, Milk, Caramel"
```

```
new Caramel( new Milk( new Espresso() ) )

   Caramel --wraps--> Milk --wraps--> Espresso
   cost = 35 + (20 + (100))
```

The key trick: a decorator **is-a** `Coffee` *and* **has-a** `Coffee`. Being a `Coffee` lets it be wrapped again. Having a `Coffee` lets it delegate.

**Tell.** "Optional add-ons in any combination": pizza toppings, coffee extras, text formatting (bold + italic), middleware layers, Java's own `new BufferedReader(new FileReader(...))`.

**Trap.** Decorator vs Proxy: both wrap with the same interface. A decorator *adds* behavior. A proxy *controls access* to the thing. Another trap is forgetting the order can matter, for example when one wrapper applies a discount and another applies tax.

**One line to remember:** Decorator = same interface, wraps another one, adds something, can be stacked.

## 8. Command: turn an action into an object

**Pain.** A remote control button calls `light.on()` directly. Now the button is welded to the light. You cannot reassign it to the fan, queue the action for later, log it, or undo it.

**Fix.** Wrap the action (who to call, with what arguments) in an object with an `execute()` method. Now actions are *data*: you can store them in a list, pass them around, delay them and reverse them.

```java
interface Command {
    void execute();
    void undo();
}

class Light {                       // the receiver, does the real work
    void on()  { print("light on"); }
    void off() { print("light off"); }
}

class LightOnCommand implements Command {
    private final Light light;
    LightOnCommand(Light l) { this.light = l; }
    public void execute() { light.on(); }
    public void undo()    { light.off(); }
}

class Remote {                      // the invoker, knows nothing about lights
    private final Deque<Command> history = new ArrayDeque<>();
    void press(Command c) { c.execute(); history.push(c); }
    void undoLast() { if (!history.isEmpty()) history.pop().undo(); }
}

Remote r = new Remote();
r.press(new LightOnCommand(new Light()));
r.undoLast();
```

Four roles, worth naming out loud in an interview:

| Role | In the example | Job |
| --- | --- | --- |
| Command | `Command` interface | Declares `execute()` and `undo()` |
| Concrete command | `LightOnCommand` | Holds the receiver and the arguments |
| Receiver | `Light` | Does the real work |
| Invoker | `Remote` | Triggers commands, keeps history |

**Tell.** "Undo/redo", "queue of jobs", "schedule an action", "log every operation", "macro of several actions": text editor, remote control, task scheduler, transaction log.

**Trap.** Undo needs the command to remember the *previous state* (for a text edit, the text it removed), not just reverse the verb. And Command vs Strategy: a Strategy is *how* to do one thing. A Command is *a specific request* packaged up to run later.

**One line to remember:** Command = a request wrapped in an object, so you can queue, log and undo it.

## 9. Chain of Responsibility: pass it along until someone handles it

**Pain.** A support ticket can be solved by level 1, level 2 or a manager, depending on severity. The sender ends up with a big `if/else` that knows every handler and the rules for each.

**Fix.** Link the handlers in a chain. Each one checks "is this mine?". If yes it handles the request, and if not it passes it to the next one. The sender only talks to the first link.

```java
abstract class Handler {
    private Handler next;
    Handler setNext(Handler n) { this.next = n; return n; }

    void handle(Ticket t) {
        if (canHandle(t)) process(t);
        else if (next != null) next.handle(t);
        else print("nobody could handle it");
    }
    protected abstract boolean canHandle(Ticket t);
    protected abstract void process(Ticket t);
}

class Level1 extends Handler {
    protected boolean canHandle(Ticket t) { return t.severity() <= 1; }
    protected void process(Ticket t)      { print("L1 solved it"); }
}
class Level2  extends Handler { /* severity <= 2 */ }
class Manager extends Handler { /* severity <= 3 */ }

Handler chain = new Level1();
chain.setNext(new Level2()).setNext(new Manager());
chain.handle(new Ticket(2));      // L1 skips, L2 handles
```

```
request --> [Level1] --no--> [Level2] --no--> [Manager] --no--> unhandled
               |yes             |yes             |yes
             done             done             done
```

**Two flavours.** In the strict version exactly one handler handles it and the chain stops (ATM cash dispenser: 2000 notes, then 500, then 100). In the pipeline version every handler does its part and passes it on (logging levels, middleware, validation steps).

**Tell.** "Request goes through several possible handlers": approval workflow, logger levels, ATM cash dispensing, validation pipeline, web middleware.

**Trap.** A request can fall off the end with nobody handling it, so decide what happens then. And Chain vs Decorator: Decorator always calls the inner object and adds to it. A chain *may stop* partway.

**One line to remember:** Chain = handlers in a linked list, each handles it or forwards it.

## 10. Adapter, Facade, Proxy: three wrappers with three different jobs

All three put a class in front of another class. They are confused constantly because the code looks alike. The *reason* for the wrapper is what separates them.

### 10a. Adapter: make an incompatible interface fit

**Pain.** Your app expects `PaymentGateway.pay(amount)`. A third-party library gives you `OldBank.makeTransfer(cents, currency)`. You cannot edit their code.

**Fix.** A small class that implements *your* interface and translates calls into *theirs*.

```java
interface PaymentGateway { void pay(double amount); }

class OldBank {                                   // third party, untouchable
    void makeTransfer(long cents, String currency) { /* ... */ }
}

class OldBankAdapter implements PaymentGateway {
    private final OldBank bank = new OldBank();
    public void pay(double amount) {
        bank.makeTransfer((long) (amount * 100), "INR");
    }
}
```

**Tell.** "Integrate a legacy system or third-party SDK". Mental image: a travel plug adapter.

### 10b. Facade: one easy door to a messy subsystem

**Pain.** To play a movie, the client must turn on the projector, lower the screen, set the sound system and dim the lights, in the right order.

**Fix.** One class with a method like `watchMovie()` that does all of it. The subsystem classes stay available for people who need them.

```java
class HomeTheaterFacade {
    private Projector projector; private Screen screen; private Amp amp; private Lights lights;
    void watchMovie(String title) {
        lights.dim(); screen.down(); projector.on(); amp.setSurround(); projector.play(title);
    }
}
```

**Tell.** "Simplify a complex module", "a single entry point". It adds no new behavior, it only hides complexity.

### 10c. Proxy: a stand-in that controls access

**Pain.** Loading a huge image is slow, a remote call is costly, or some users should not be allowed to touch the object at all.

**Fix.** A class with the *same interface* as the real one that sits in front of it and decides whether, when and how to forward.

```java
interface Image { void display(); }

class RealImage implements Image {
    RealImage(String file) { /* slow disk load here */ }
    public void display() { /* draw */ }
}

class LazyImageProxy implements Image {
    private final String file;
    private RealImage real;                       // not loaded yet
    LazyImageProxy(String file) { this.file = file; }
    public void display() {
        if (real == null) real = new RealImage(file);   // load on first use only
        real.display();
    }
}
```

Common proxy flavours: **virtual** (lazy loading, above), **protection** (permission check), **caching** (return stored result), **remote** (hides a network call).

| Pattern | Interface relation | Why it wraps | Adds behavior? |
| --- | --- | --- | --- |
| Adapter | Changes it (A to B) | Two interfaces do not match | No, translates |
| Facade | Creates a new simpler one | Subsystem is too complex | No, simplifies |
| Proxy | Keeps it identical | Control access to the real object | Access control only |
| Decorator | Keeps it identical | Add features | Yes |

**One line to remember:** Adapter fixes the *shape*, Facade hides the *mess*, Proxy guards the *access*.

## 11. Composite, Bridge, Template Method

### 11a. Composite: treat one and many the same way

**Pain.** A folder holds files and other folders. To compute total size, the client needs `if (item is file) ... else loop through children and recurse`, and has to repeat that everywhere.

**Fix.** Give files and folders the *same interface*. A folder implements it by asking each of its children, so recursion happens inside the objects.

```java
interface FsItem { long size(); }

class File implements FsItem {
    private final long bytes;
    File(long b) { this.bytes = b; }
    public long size() { return bytes; }
}

class Folder implements FsItem {
    private final List<FsItem> children = new ArrayList<>();
    void add(FsItem i) { children.add(i); }
    public long size() {
        long total = 0;
        for (FsItem c : children) total += c.size();   // child may be a File or a Folder
        return total;
    }
}
```

```
Folder root
  |-- File a (10)
  |-- Folder docs
        |-- File b (5)
        |-- File c (7)

root.size() = 10 + docs.size() = 10 + (5 + 7) = 22
```

**Tell.** Any tree: file system, org chart, menu with submenus, UI components, an expression tree.

### 11b. Bridge: split two things that vary independently

**Pain.** Shapes (circle, square) times colors (red, blue) by inheritance gives `RedCircle`, `BlueCircle`, `RedSquare`, `BlueSquare`. Add one shape and one color and the class count is multiplied, not added.

**Fix.** Keep two separate hierarchies and connect them with a field. Total classes = shapes + colors, not shapes x colors.

```java
interface Color { String fill(); }
class Red  implements Color { public String fill() { return "red"; } }
class Blue implements Color { public String fill() { return "blue"; } }

abstract class Shape {
    protected final Color color;              // the bridge
    Shape(Color c) { this.color = c; }
    abstract void draw();
}
class Circle extends Shape {
    Circle(Color c) { super(c); }
    void draw() { print("circle in " + color.fill()); }
}

new Circle(new Blue()).draw();
```

**Tell.** "Two dimensions of variation": device x remote, shape x color, message type x delivery channel. Structurally it looks like Strategy, but its intent is to *prevent a class explosion*, designed up front.

### 11c. Template Method: fixed skeleton, custom steps

**Pain.** Importing CSV, JSON and XML all follow the same recipe (open, parse, validate, save, close). Copy pasting the recipe into three classes means fixing a bug three times.

**Fix.** The base class writes the recipe once as a `final` method. Subclasses override only the steps that differ.

```java
abstract class DataImporter {
    public final void run() {              // the template, subclasses cannot change the order
        open();
        List<Record> r = parse();
        validate(r);
        save(r);
        close();
    }
    abstract List<Record> parse();         // each format differs here
    void open()  { /* common */ }
    void close() { /* common */ }
    void validate(List<Record> r) { /* common */ }
    void save(List<Record> r)     { /* common */ }
}
class CsvImporter extends DataImporter {
    List<Record> parse() { /* split by comma */ return null; }
}
```

**Tell.** "Same process, a few steps differ": data pipelines, game turns, report generators, test frameworks (setUp, test, tearDown).

**Trap.** Template Method uses *inheritance* and fixes the steps at compile time. Strategy uses *composition* and swaps the whole algorithm at runtime. When both would work, prefer Strategy.

**One line to remember:** Composite = leaf and group share an interface. Bridge = two hierarchies joined by a field. Template = parent owns the order, children fill the steps.

## 12. Quick notes: Iterator, Mediator, Memento

These show up less, so here is the short version.

**Iterator.** *Pain:* callers need to walk a collection but you do not want to expose whether it is an array, list or tree. *Fix:* the collection hands out an object with `hasNext()` and `next()`. In Java you already use it every time you write a for-each loop, because `Iterable` and `Iterator` are the pattern. To implement your own, return an `Iterator<T>` from `iterator()` that remembers its own position.

```java
class Playlist implements Iterable<Song> {
    private final List<Song> songs = new ArrayList<>();
    public Iterator<Song> iterator() { return songs.iterator(); }   // or a custom one
}
for (Song s : playlist) { /* works because of Iterable */ }
```

**Mediator.** *Pain:* ten objects all hold references to each other (chat users messaging directly, planes talking to every other plane). N objects means about N x N links. *Fix:* everyone talks only to a central mediator, which routes messages. Links drop to N. *Tell:* chat room, air traffic control, a form where fields depend on each other. *Trap:* the mediator can grow into a god class, and it looks like Observer. Observer is one-to-many broadcast. Mediator is many-to-many routing with logic in the middle.

**Memento.** *Pain:* you want undo or a snapshot, but the object's fields are private and you do not want to break encapsulation. *Fix:* the object creates a sealed snapshot of its own state (the memento) and can later restore from it. A caretaker keeps the snapshots but cannot read inside them. *Tell:* editor undo, game save points, checkpoints. *Trap:* Command undoes by *reversing an action*. Memento undoes by *restoring a saved state*. Real editors often use both.

Skip for now unless you have spare time: **Visitor** (add new operations to a fixed class tree using double dispatch), **Flyweight** (share intrinsic state among millions of tiny objects), **Prototype** (clone instead of construct), **Interpreter**.

## 13. The confusing pairs, settled

Interviewers love asking "how is X different from Y" because it checks whether you understand intent and not just diagrams. Each row gives you a one-sentence answer you can say out loud.

| Pair | Same on the surface | The real difference |
| --- | --- | --- |
| Strategy vs State | Both delegate to an interface held in a field | Strategy: the client picks the algorithm and it rarely changes. State: the object moves itself between states, and states trigger the transitions. |
| Decorator vs Proxy | Both wrap and share the interface | Decorator adds behavior and can be stacked. Proxy controls access (lazy, auth, cache) and is usually one layer. |
| Adapter vs Facade | Both wrap something | Adapter converts one interface to another expected one. Facade gives a simpler front for many classes. |
| Adapter vs Bridge | Both connect two sides | Adapter is a retrofit for things that already exist. Bridge is planned upfront so two hierarchies vary independently. |
| Factory Method vs Abstract Factory | Both hide `new` | Factory Method makes one product via a subclass. Abstract Factory makes a consistent family of products. |
| Factory vs Builder | Both create objects | Factory chooses *which class*. Builder assembles *one complex object* step by step. |
| Observer vs Mediator | Both decouple objects | Observer: one source broadcasts to many listeners. Mediator: many peers route through one coordinator that has logic. |
| Template Method vs Strategy | Both vary an algorithm | Template: inheritance, skeleton fixed, steps overridden. Strategy: composition, whole algorithm replaced at runtime. |
| Command vs Strategy | Both wrap behavior in an object | Strategy is *how* to do one kind of thing. Command is *one specific request* kept for later, queueing or undo. |
| Chain of Responsibility vs Decorator | Both link objects in a line | Decorator always passes through and adds. Chain handlers may stop the request. |
| Command vs Memento | Both support undo | Command reverses the action. Memento restores a saved snapshot. |

## 14. Which patterns show up in which LLD problem

In a real round nobody says "use Observer". They say "design a parking lot". This table is what to scan for once the problem lands. Do not force a pattern into every row, since one or two well-justified ones beat five decorative ones.

| Classic problem | Patterns that usually fit | Why |
| --- | --- | --- |
| Parking lot | Strategy (fee calculation, slot allocation), Factory (vehicle or ticket), Singleton (lot manager) | Pricing and slot-picking vary, vehicle types are chosen at runtime |
| Vending machine / ATM | State (+ Chain of Responsibility for ATM cash notes) | Behavior depends on status, notes dispensed by denomination |
| Elevator system | State (idle, moving up, moving down), Strategy (scheduling algorithm), Observer (floor displays) | Direction is a state, dispatch logic is swappable |
| Notification system | Observer, Strategy or Factory (channel), Decorator (add retry, logging) | Many subscribers, many channels |
| Logger | Singleton, Chain of Responsibility (levels), Strategy (output sink), Observer (multiple appenders) | One instance, level filtering, sink varies |
| Food delivery / ride sharing | Strategy (matching, pricing), State (order or ride status), Observer (live status updates) | Status lifecycle plus real-time updates |
| Text editor | Command (undo/redo), Memento (snapshot), Composite (document tree) | Every edit must be reversible |
| File system | Composite, Iterator (traversal), Visitor if asked for many operations | Folder tree |
| Splitwise / expense sharing | Strategy (equal, exact, percent split), Observer (balance notifications), Factory (split type) | Split rules vary |
| Stock exchange / pub-sub | Observer, Command (orders), Strategy (matching rules) | Price feeds and order handling |
| Chess / board games | State (turn, game status), Strategy (move rules per piece), Command (move history and undo), Factory (pieces) | Each piece has different rules |
| Library management | Observer (due date notifications), Strategy (fine calculation), Factory (member or book type), Builder (search query) | Mixed rules and optional filters |
| Coffee or pizza ordering | Decorator (add-ons), Builder (order config), Factory (base items) | Stackable extras |
| Rate limiter | Strategy (token bucket, sliding window), Singleton or Factory (per-user limiter) | Algorithm choice |

**How to use this in the room.** Do not start by naming patterns. Start with entities and relationships, write the core classes, then say "this part has different payment methods and will keep growing, so I will put it behind a Strategy interface". Naming the *pain* before the pattern is what shows you understand it.

## 15. Recall drill

Reading is not remembering. Cover the answer, say it out loud or type it, then open the toggle. Do these tomorrow again and you will feel the difference.

<details><summary>Q1. A document goes draft, review, published. Each status allows different actions. Which pattern, and what does it replace?</summary>

State. It replaces a `switch` on a status field inside every method with one class per status, each deciding what the action means and which state comes next.

</details>

<details><summary>Q2. Name the three things you need for a thread-safe lazy Singleton in Java, or give the shortest alternative.</summary>

Private constructor, static `volatile` instance, double-checked locking with `synchronized`. Shortest alternatives: the holder idiom, or a single-element `enum`.

</details>

<details><summary>Q3. Why does inheritance fail for coffee with 4 optional add-ons, and what replaces it?</summary>

Every combination needs its own subclass (16 for 4 add-ons, doubling per add-on). Decorator replaces it: each add-on wraps a `Coffee`, implements `Coffee`, and delegates then adds its own cost.

</details>

<details><summary>Q4. Strategy and State have identical class diagrams. How do you tell them apart in one sentence?</summary>

In Strategy the client chooses the algorithm and it stays put. In State the object's own status changes and the state objects trigger the transitions.

</details>

<details><summary>Q5. Logs must go to console, file and Slack depending on severity. Which pattern, and why is it not Observer?</summary>

Chain of Responsibility, with one handler per level, where a handler may stop the request. Observer would notify every listener on every event, with no per-listener decision to stop or skip.

</details>

<details><summary>Q6. A text editor needs undo and redo. Which pattern and what must each action object store?</summary>

Command. Each command stores its receiver, its arguments, and enough *previous state* to reverse itself in `undo()`. The invoker keeps an undo stack and a redo stack.

</details>

<details><summary>Q7. You must call a third-party SDK with a different method signature than your interface. Adapter, Facade or Proxy?</summary>

Adapter. Implement your interface and translate calls into the SDK's methods. Facade would simplify many classes, and Proxy would keep the same interface.

</details>

<details><summary>Q8. Folders contain files and other folders. How do you compute total size without <code>instanceof</code> checks?</summary>

Composite. File and Folder share a `size()` interface. Folder sums `size()` of its children, so recursion happens inside the objects.

</details>

<details><summary>Q9. A constructor has 8 parameters, 6 optional. What do you build, and which three details make it correct?</summary>

Builder. A static inner `Builder` with chainable setters returning `this`, a private outer constructor taking the builder, and `final` fields so the result is immutable. Validate required fields in `build()`.

</details>

<details><summary>Q10. Shapes come in 3 kinds and 4 colors. How many classes by inheritance vs by Bridge?</summary>

Inheritance: 12 (3 x 4), growing as a product. Bridge: 7 (3 + 4), growing as a sum.

</details>

**Next step:** pick the five you got wrong or hesitated on, re-read only those sections, and then try one LLD problem from section 14 on paper with a timer. Ask me to review your class design afterwards.

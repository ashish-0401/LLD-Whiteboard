Every Java keyword that trips people up, explained from the problem it solves, with small runnable examples and the interview traps. Examples target Java 17 or newer, and the guide says so where older versions differ. Read the cheat sheet first, then jump to the section you need.

## Cheat sheet

| Keyword | One-line meaning | Section |
| --- | --- | --- |
| `class` | Blueprint for objects | 1 |
| `new` | Creates an object and runs its constructor | 1 |
| `this` | The current object | 1 |
| `public` `protected` `private` (none) | Who is allowed to see this member | 2 |
| `static` | Belongs to the class itself, not to any object | 3 |
| `final` | Cannot be reassigned, overridden or extended | 4 |
| `extends` | Inherit from a parent class | 5 |
| `super` | The parent's version: constructor or method | 5 |
| `@Override` | Compiler-checked promise that you are overriding | 5 |
| `abstract` | Incomplete on purpose: cannot instantiate, or no method body yet | 6 |
| `interface` | A contract: what must be done, not how | 7 |
| `implements` | This class signs that contract | 7 |
| `default` (in interface) | A ready-made method body inside an interface | 7 |
| `instanceof` | Is this object of this type? | 8 |
| `static class` / inner / anonymous | A class declared inside another class | 9 |
| `equals` `hashCode` `toString` | The three methods from `Object` you override | 10 |
| `try` `catch` `finally` | Handle errors, always clean up | 11 |
| `throw` / `throws` | Raise an exception / declare that a method may raise one | 11 |
| `enum` `record` `sealed` `var` | Fixed set of constants, data carrier, limited hierarchy, inferred type | 12 |
| `transient` `volatile` `synchronized` | Skip in serialization, always read fresh from memory, one thread at a time | 12 |

**Memory hook:** `static` = *class-level*. `final` = *no change*. `abstract` = *unfinished*. `interface` = *contract*. Everything else is a variation on these four ideas.

## 1. class, new, constructor, this

**class** is a blueprint. **object** is one thing built from it. `new` builds it. A **constructor** is the special method that runs during `new` to set the object up. **this** means "the object this code is running on".

```java
class Student {
    private String name;
    private int age;

    Student(String name, int age) {      // constructor: no return type, same name as class
        this.name = name;                // this.name = the field, name = the parameter
        this.age = age;
    }
    Student(String name) {
        this(name, 18);                  // this(...) calls another constructor of the same class
    }
    String describe() { return name + " (" + age + ")"; }
}

Student s = new Student("Asha");         // name = Asha, age = 18
```

**Why `this.name = name` exists.** Inside the constructor the parameter `name` hides the field `name`. Without `this.` you would assign the parameter to itself and the field stays `null`. The compiler will not warn you, which is a lovely way to lose an hour.

**Four rules people forget**

- If you write no constructor, Java gives you a free empty one (the default constructor). The moment you write *any* constructor, the free one disappears.
- `this(...)` or `super(...)` must be the *first* line of a constructor, and you can only use one of them.
- A constructor has no return type. If you add `void`, it becomes a normal method that happens to share the class name, and it will not run on `new`.
- `Student s;` creates nothing. It makes a *reference* that currently points to no object (`null`). `new Student(...)` creates the object, and `=` makes the reference point to it.

**Java is always pass by value.** For objects the value being copied is the *reference*. So a method can change the object's fields (both references point to the same object), but it cannot make your variable point somewhere else.

**Trap in interviews:** "What does `this` refer to inside a static method?" Nothing, it does not exist there. That leads straight into section 3.

## 2. Access modifiers: who can see this?

Four levels, from most open to most locked. Same class always has access to its own stuff.

| Modifier | Same class | Same package | Subclass in another package | Anywhere else |
| --- | --- | --- | --- | --- |
| `public` | yes | yes | yes | yes |
| `protected` | yes | yes | yes | no |
| (none, called package-private) | yes | yes | no | no |
| `private` | yes | no | no | no |

**Rule of thumb.** Start with `private` on every field. Open up only what other code genuinely needs. Public fields are how you end up unable to change a class without breaking ten others, which is the whole reason encapsulation exists.

```java
class Account {
    private double balance;                         // nobody outside can touch it directly

    public double getBalance() { return balance; }  // controlled read
    public void deposit(double amt) {               // controlled write, with a rule
        if (amt <= 0) throw new IllegalArgumentException("amount must be positive");
        balance += amt;
    }
}
```

That pattern (private field, public method that guards it) is **encapsulation**. If an interviewer asks "what is encapsulation", that is the answer, plus the *why*: the class can change its internals later without breaking callers.

**Gotchas**

- Top-level classes can only be `public` or package-private. `private class Foo` at top level is a compile error. Only nested classes can be private.
- `protected` is wider than it sounds: it includes the *whole package*, not just subclasses.
- Methods in an `interface` are implicitly `public`. That is why implementing classes must write `public` on them, and the compiler error "attempting to assign weaker access privileges" is exactly this mistake.
- `private` is per *class*, not per object. Two `Account` objects can read each other's private `balance` inside the `Account` class.

## 3. static: belongs to the class, not to any object

Without `static`, every object gets its own copy of a field. With `static`, there is exactly **one copy**, owned by the class, shared by all objects. It exists even if you never create an object.

```java
class Counter {
    static int total = 0;          // one copy for the whole class
    int mine = 0;                  // one copy per object
    static final int MAX;
    static { MAX = 100; }          // static block: runs once, when the class is first loaded

    Counter() { total++; mine++; }
    static int getTotal() { return total; }   // static method: no object needed
}

new Counter(); new Counter();
Counter.getTotal();                // 2  (call through the class name, not an object)
Counter.MAX;                       // 100
```

After two `new Counter()` calls, `total` is 2 but each object's `mine` is 1.

**Where `static` can go**

| On a... | Meaning |
| --- | --- |
| Field | One shared copy for the class |
| Method | Callable without an object, no `this` inside |
| Block | Runs once at class load, used for complex constant setup |
| Nested class | Does not need an outer object (section 9) |
| Import | `import static java.lang.Math.*;` lets you write `sqrt(4)` instead of `Math.sqrt(4)` |

**The one rule behind most static errors:** a static method has no `this`, so it cannot touch instance fields or call instance methods directly. The compiler message "non-static variable cannot be referenced from a static context" is this exact thing. It is also why `main` is static: the JVM needs to start your program before any object exists.

```java
class Demo {
    int x = 5;
    static void f() { System.out.println(x); }   // compile error: which object's x?
}
```

Static code can reach instance members only through an actual object: `new Demo().x`.

**Static methods are not overridden, they are hidden.** The method called depends on the *declared type* of the variable, not the real object. This is the most common "output of this program" trick question.

```java
Animal a = new Dog();
a.kind();      // calls Animal.kind(), because the variable's type is Animal
```

**When to use static in real code:** constants (`static final`), utility functions that need no state (`Math.max`), factory methods (`List.of`), and the Singleton instance. **When not to:** anything that holds per-object data, and mutable static state in general, because it is shared by every thread and makes tests depend on each other.

## 4. final: locked in

`final` means "this cannot change after it is set". What exactly cannot change depends on where you put it.

| On a... | What it locks |
| --- | --- |
| Variable or field | Cannot be reassigned after the first assignment |
| Method | Subclasses cannot override it |
| Class | Nobody can extend it (`String`, `Integer` and all wrapper classes are final) |
| Parameter | The method cannot reassign that parameter |

```java
class Config {
    final int port;                          // blank final: must be set exactly once, in every constructor
    Config(int p) { this.port = p; }

    final void log() { System.out.println("log"); }   // subclasses cannot override
}

final class Money { }                        // class Euro extends Money  -> compile error
```

**The big trap: `final` locks the reference, not the object.**

```java
final List<String> names = new ArrayList<>();
names.add("Asha");                // fine, the list itself is mutable
names = new ArrayList<>();        // compile error, the variable cannot point elsewhere
```

A `final` variable always points to the same object, but that object's insides can still change. If you want the contents locked too, the object has to be immutable (all fields `final`, no setters, no leaking mutable internals). `String` is the textbook example, and records (section 12) give you this nearly for free.

**`final` vs `finally` vs `finalize`.** Three unrelated things with similar names, and a classic trick question.

- `final`: the modifier above.
- `finally`: the block after `try`/`catch` that always runs (section 11).
- `finalize()`: an old method called by the garbage collector. Deprecated for removal, never use it.

**`static final`** together makes a true constant. Convention is `UPPER_SNAKE_CASE`: `static final int MAX_RETRIES = 3;`.

**Why bother:** fewer bugs (a value that cannot change cannot be changed by mistake), thread safety for free on immutable data, and it signals intent to the next reader. Make fields `final` by default and remove it only when you need to.

## 5. extends, super, @Override, and overload vs override

**extends** makes a child class that inherits the parent's non-private fields and methods. Use it only for a real "is-a" relationship (a `Dog` is an `Animal`). Java allows **one** parent class only.

**super** is how the child reaches the parent: `super(...)` calls the parent's constructor, `super.method()` calls the parent's version of a method.

```java
class Animal {
    Animal(String n) { System.out.println("Animal(" + n + ")"); }
    String sound() { return "..."; }
}

class Dog extends Animal {
    Dog() {
        super("rex");                 // parent is built first, always
        System.out.println("Dog()");
    }
    @Override
    String sound() { return "Woof, parent says " + super.sound(); }
}

new Dog().sound();
// prints:   Animal(rex)
//           Dog()
// returns:  "Woof, parent says ..."
```

**Constructor order:** the parent constructor always runs before the child's body. If you do not write `super(...)` yourself, Java quietly inserts `super()`. If the parent has no no-argument constructor, that hidden call fails to compile, which is the usual reason for the error "constructor Animal in class Animal cannot be applied to given types". Fix it by calling `super(args)` explicitly.

**@Override** is an annotation that tells the compiler "I mean to override a parent method". If you typo the name or get the parameter types wrong, you get a compile error instead of a silent new method that never gets called. Always write it.

### Override vs overload

These sound alike and mean opposite things. Interviewers ask this every year.

|  | Overload | Override |
| --- | --- | --- |
| Where | Same class (or inherited) | Child class replaces a parent method |
| Signature | Same name, **different parameters** | Same name, **same parameters** |
| Decided | At **compile time** by the declared types | At **run time** by the real object |
| Another name | Compile-time polymorphism | Run-time polymorphism |

```java
class Animal {
    void show(Object o) { System.out.println("show(Object)"); }
    void show(String s) { System.out.println("show(String)"); }
}

Animal a = new Animal();
a.show("str");              // show(String)
Object obj = "str";
a.show(obj);                 // show(Object)  <- same real object, but the variable's type is Object
```

The second call surprises people. Overloads are picked by what the compiler can *see* (the variable's declared type), not by what the object actually is.

**Override rules that get asked**

- Same name and parameter list. Return type must be the same or a subtype (a *covariant* return).
- Cannot reduce visibility (`public` in parent means `public` in child).
- Cannot override `private`, `static` or `final` methods. A private method is invisible to the child, a static one is hidden (section 3), and a final one is locked (section 4).
- Overriding method can throw fewer or narrower checked exceptions, never broader.

**Fields are not polymorphic.** If both classes declare a field called `name`, `Animal a = new Dog(); a.name` reads the *Animal* field, because field access is decided by the declared type. Avoid reusing field names in a hierarchy. The safe habit is `private` fields plus getters, and getters *are* overridden properly.

**Prefer composition when you can.** Inheritance welds the child to the parent's internals. "Has-a" (a `Car` has an `Engine`) is usually more flexible than "is-a", which is why most design patterns use interfaces and fields rather than deep class trees.

## 6. abstract: deliberately unfinished

`abstract` means "this is incomplete on purpose, a subclass must finish it". It applies to two things.

- **An abstract method** has a signature and no body: `abstract double area();`. It says *what* must exist, not *how*.
- **An abstract class** cannot be instantiated with `new`. It exists to be extended.

```java
abstract class Shape {
    private final String label;
    Shape(String label) { this.label = label; }      // yes, abstract classes can have constructors

    abstract double area();                          // no body: every subclass must supply one

    String describe() {                              // normal method, shared by all shapes
        return label + " area=" + area();            // can call the abstract method
    }
}

class Circle extends Shape {
    double r;
    Circle(double r) { super("circle"); this.r = r; }
    double area() { return Math.round(Math.PI * r * r * 100) / 100.0; }
}

class Square extends Shape {
    double s;
    Square(double s) { super("square"); this.s = s; }
    double area() { return s * s; }
}

Shape[] shapes = { new Circle(2), new Square(3) };
for (Shape s : shapes) System.out.println(s.describe());
// circle area=12.57
// square area=9.0

new Shape("x");   // compile error: Shape is abstract; cannot be instantiated
```

That `describe()` method is the whole point. The parent writes the shared logic once and calls `area()` without knowing who will answer. Each child fills in the one part that differs. You will recognise this as the **Template Method** pattern from the other guide.

**Rules**

- A class with even one abstract method must itself be declared `abstract`.
- A class can be `abstract` with **zero** abstract methods. That is legal, and it is how you say "never create this directly".
- A non-abstract subclass must implement *every* inherited abstract method, or be declared abstract itself.
- Abstract classes **can** have fields, constructors, concrete methods and static methods. Interfaces mostly cannot (section 7).
- `abstract` cannot be combined with `final` (final forbids overriding, abstract demands it), `private` (child cannot see it to implement it) or `static` (nothing to override). All three are compile errors.

**When to reach for it.** You have a family of classes that share *state or code* plus a few steps that differ. Shared state or code is the key phrase, because if there is nothing to share, an interface is the better fit. Section 7 gives you the full decision table.

## 7. interface, implements, default, and interface vs abstract class

An **interface** is a contract: a list of things a class promises it can do, with no commitment on how. **implements** is the class signing the contract. A class can implement **many** interfaces, which is Java's answer to "no multiple inheritance of classes".

```java
interface Flyer {
    int MAX_ALT = 10000;                 // implicitly public static final: a constant, never a variable
    void fly();                          // implicitly public abstract

    default void land() {                // default method: has a body, implementing class may skip it
        System.out.println("landing (default)");
    }
    static Flyer noop() { return () -> {}; }   // static method: called as Flyer.noop()
    private void helper() { }            // private method (Java 9+): shared code for the defaults
}

interface Swimmer {
    void swim();
    default void land() { System.out.println("swimmer land"); }
}

class Duck implements Flyer, Swimmer {
    public void fly()  { System.out.println("duck flies"); }   // must be public
    public void swim() { System.out.println("duck swims"); }

    @Override public void land() {       // both parents have land(): Java forces you to pick
        Flyer.super.land();              // Interface.super.method() picks a specific parent
        Swimmer.super.land();
    }
}
```

Calling `new Duck().land()` prints `landing (default)` then `swimmer land`.

**What an interface can contain**

| Member | Notes |
| --- | --- |
| Abstract methods | Implicitly `public abstract`. The classic form. |
| `default` methods | Body included. Added in Java 8 so interfaces like `List` could gain methods without breaking every existing implementer. |
| `static` methods | Utilities that belong with the interface. Not inherited by implementers. |
| `private` methods | Java 9+, helpers for default and static methods. |
| Constants | Implicitly `public static final`. Assigning to one is a compile error. |
| Instance fields | **Not allowed.** Interfaces hold no per-object state. |
| Constructors | **Not allowed.** |

**The diamond problem.** If a class inherits the same default method name from two interfaces, the compiler refuses until you override it yourself and choose (as `Duck` does above). With no override you get "types Flyer and Swimmer are incompatible". Classes win over interfaces: if a parent *class* has the method, that version is used and there is no conflict.

**Functional interface.** An interface with exactly one abstract method (`Runnable`, `Comparator`, `Function`). You can write it as a lambda: `Runnable r = () -> System.out.println("hi");`. Annotate your own with `@FunctionalInterface` and the compiler enforces the one-method rule.

**Interfaces can extend other interfaces**, and unlike classes, an interface can extend several: `interface A extends B, C`.

### Interface vs abstract class

|  | Interface | Abstract class |
| --- | --- | --- |
| Relationship | "can do" (`Comparable`, `Flyer`) | "is a kind of" (`Circle` is a `Shape`) |
| How many a class can use | Implement **many** | Extend **one** |
| Instance fields | No (only constants) | Yes |
| Constructors | No | Yes |
| Method bodies | Only `default`, `static`, `private` | Any |
| Access modifiers on members | Public (methods) | Any |
| Typical job | Define a capability or a pluggable behavior | Share state and code across closely related classes |

**How to decide, in order**

1. Do the types need shared fields or constructor logic? Then abstract class.
2. Might a class need to play several roles at once (`Duck` flies and swims)? Then interface, since you can only extend one class.
3. Are you describing a behavior that unrelated classes could share (`Comparable`, `Serializable`, `Payable`)? Interface.
4. Not sure? Interface. It is the more flexible default, and it is what every design pattern in the other guide uses (Strategy, Observer, Command and the rest are interfaces).

A common real-world combination is both: an interface for the contract plus an abstract class that implements it partially for convenience (`List` and `AbstractList` in the JDK).

## 8. Polymorphism, casting, instanceof

**Polymorphism** means "one variable type, many real behaviors". You hold a parent-typed reference, and Java runs the child's version of the method at run time.

```java
Animal a = new Dog();                // left side: reference type. right side: real object type.

a.sound();     // "Woof, parent says ..."   method: decided by the REAL object (Dog), at run time
a.name;        // "animal-field"           field:  decided by the REFERENCE type (Animal), at compile time
a.kind();      // "Animal.kind"            static: decided by the REFERENCE type, at compile time
```

So the full rule is: **overridden instance methods follow the object. Fields, static methods and overloads follow the declared type.** If you can say that sentence, you can answer nearly every "what does this print" question.

**Upcasting and downcasting**

```java
Animal a = new Dog();       // upcast: child to parent. Automatic and always safe.
Dog d = (Dog) a;            // downcast: parent to child. Needs an explicit cast, checked at run time.

Object x = Integer.valueOf(1);
String bad = (String) x;    // compiles fine, throws ClassCastException when it runs
```

The compiler only checks that the cast *could* make sense. The JVM checks that it actually does. That is the origin of `ClassCastException`.

**instanceof** asks "is this object really of that type?" before you cast.

```java
Object o = "hello";

if (o instanceof String) {                       // old style: check, then cast
    String s = (String) o;
}

if (o instanceof String s && s.length() > 3) {   // Java 16+: check, cast and name it in one step
    System.out.println(s.toUpperCase());         // HELLO
}
```

`null instanceof Anything` is always `false`, so it also doubles as a null check.

**Why polymorphism matters beyond interviews.** It is what lets you write `List<Shape>` and loop calling `area()` without a single `if (shape is a circle)`. Every design pattern in the other guide is this idea wearing a different hat. If you find yourself writing a chain of `instanceof` checks to decide what to do, that is usually a sign the behavior belongs inside the classes as an overridden method.

| Decided by... | What |
| --- | --- |
| Real object, at run time | Overridden instance methods |
| Declared type, at compile time | Fields, static methods, overload choice, private methods |

## 9. Nested, inner, local and anonymous classes

Java lets you declare a class inside another class. There are four kinds, and the only question that separates them is: **does it need an instance of the outer class?**

| Kind | Declared | Needs an outer object? | Typical use |
| --- | --- | --- | --- |
| Static nested | `static class X` inside a class | No | Helper types tied to the outer class (Builder, Node in a linked list) |
| Inner (non-static) | `class X` inside a class | **Yes** | Object that only makes sense next to one outer object (an Iterator over its collection) |
| Local | Inside a method body | Yes, if the method is an instance method | Rare. One-off helper inside one method |
| Anonymous | `new Interface() { ... }` with no name | Same as local | One-time implementation, mostly replaced by lambdas |

```java
class Outer {
    private int x = 10;
    static int sx = 5;

    class Inner {                            // sees ALL of Outer's members, even private ones
        int get() { return x; }              // x belongs to the Outer object this Inner lives in
    }
    static class Nested {                    // no outer object, so only static members are visible
        int get() { return sx; }             // returning x here would not compile
    }

    Runnable local() {
        int base = 100;                      // captured by the class below, so must be effectively final
        class Local implements Runnable {
            public void run() { System.out.println("local " + (base + x)); }
        }
        return new Local();
    }
}

Outer o = new Outer();
Outer.Inner in = o.new Inner();              // inner needs an outer object: o.new Inner()
in.get();                                    // 10
new Outer.Nested().get();                    // 5, no outer object at all
o.local().run();                             // local 110

Comparator<String> byLen = new Comparator<>() {          // anonymous class
    public int compare(String a, String b) { return a.length() - b.length(); }
};
```

**Default to `static` nested.** An inner class silently keeps a hidden reference to its outer object. That is convenient, but it also keeps the outer object alive in memory for as long as the inner one exists, which causes real memory leaks (a classic in Android code). Make a nested class `static` unless it truly needs the outer instance.

**Effectively final.** Local and anonymous classes (and lambdas) can read local variables from the enclosing method only if those variables are never reassigned after being set. Otherwise: "local variables referenced from a lambda expression must be final or effectively final". The reason is that the captured value is *copied*, so allowing reassignment would make the two copies disagree.

**Anonymous class vs lambda.** If the interface has a single abstract method, a lambda is shorter: `(a, b) -> a.length() - b.length()`. Anonymous classes are still needed when the type has several abstract methods or you need fields or state of its own. One more difference worth knowing: inside a lambda `this` means the enclosing class, inside an anonymous class `this` means the anonymous object itself.

## 10. == vs equals, hashCode, toString

Every class in Java silently extends `Object`, and `Object` hands you three methods you are expected to override: `equals`, `hashCode`, `toString`.

### == vs equals()

- `==` on primitives compares **values**. `5 == 5` is true.
- `==` on objects compares **references**: are these literally the same object in memory?
- `.equals()` compares **meaning**, as defined by the class. By default (from `Object`) it falls back to `==`, so you must override it for your own classes.

```java
String x = "hi", y = "hi", z = new String("hi");
x == y;          // true   both literals point to the same pooled String
x == z;          // false  new String(...) forces a fresh object
x.equals(z);     // true   same characters

Integer i1 = 127, i2 = 127, j1 = 128, j2 = 128;
i1 == i2;        // true   Integer caches -128..127, so these are the same object
j1 == j2;        // false  outside the cache, two separate objects
j1.equals(j2);   // true
```

The rule: **use `==` for primitives and `null` checks, `.equals()` for objects.** Comparing strings or boxed numbers with `==` works on small examples and then fails in production, which is why it is such a popular bug.

### Overriding equals and hashCode together

```java
class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;                    // same object, quick exit
        if (!(o instanceof Point p)) return false;     // also handles null
        return x == p.x && y == p.y;                   // compare the fields that define identity
    }
    @Override public int hashCode() { return Objects.hash(x, y); }
    @Override public String toString() { return "Point(" + x + "," + y + ")"; }
}
```

**The contract, in one line:** if `a.equals(b)` is true, then `a.hashCode() == b.hashCode()` must be true. (The reverse is not required: different objects may share a hash.)

**Why it exists.** `HashMap` and `HashSet` first use `hashCode()` to pick a bucket, then `equals()` to find the match inside it. If you override `equals` but forget `hashCode`, two "equal" objects land in different buckets and the set treats them as different:

```java
Set<Point>    good = new HashSet<>();  // Point has both methods
good.add(new Point(1, 2)); good.add(new Point(1, 2));
good.size();   // 1

Set<BadPoint> bad = new HashSet<>();   // BadPoint overrides equals only
bad.add(new BadPoint(1)); bad.add(new BadPoint(1));
bad.size();    // 2 (almost always, since the default hashCode differs per object)
```

**Pitfalls**

- Never use a field that changes after insertion in `hashCode`. If a key's hash changes while it sits in a `HashMap`, you can no longer find it.
- `equals(Point p)` (parameter typed `Point`) is an *overload*, not an override. It compiles, and `HashSet` ignores it. `@Override` catches this at compile time, which is another reason to always write it.
- `getClass() != o.getClass()` is the stricter alternative to `instanceof` and is safer when subclasses could break symmetry. For simple final data classes, `instanceof` is fine.
- In practice, let the IDE generate these, or use a `record` (section 12), which writes all three correctly for you.

### toString()

The default prints something like `Point@1b6d3586` (class name plus a hash), which helps nobody. Override it for any class you will ever print or log. Printing an object, string concatenation, and logging all call it automatically.

## 11. Exceptions: try, catch, finally, throw, throws

An exception is an object that says "something went wrong". When one is thrown, Java abandons the current line, unwinds up the call stack, and looks for a `catch` that matches. If nothing catches it, the program crashes with a stack trace.

<div class="diagram" data-diagram="exception-hierarchy" data-label="Exception hierarchy: only RuntimeException and Error are unchecked"></div>

Everything throwable descends from `Throwable`. The split that matters is **checked vs unchecked**, because the compiler treats them differently.

- **Checked** (`Exception` and its subclasses, except `RuntimeException`): the compiler forces you to either catch it or declare it with `throws`. Used for failures outside your control that callers can reasonably recover from (missing file, network down).
- **Unchecked** (`RuntimeException` and its subclasses, plus `Error`): the compiler does not care. These are usually bugs in the code (null, bad index, bad cast, bad argument). You fix the code instead of catching.

| Keyword | Meaning |
| --- | --- |
| `try` | The code that might fail |
| `catch` | Handle one specific failure type |
| `finally` | Runs no matter what, used for cleanup |
| `throw` | A **statement**: raises an exception object right now |
| `throws` | A **declaration** on a method signature: "callers must deal with these" |

`throw` vs `throws` is a favourite quiz question. One letter. `throw` does the action, `throws` announces the possibility.

```java
class InsufficientFunds extends Exception {          // extends Exception, so it is checked
    InsufficientFunds(String m) { super(m); }
}

static void withdraw(int bal, int amt) throws InsufficientFunds {   // declaration
    if (amt > bal) throw new InsufficientFunds("need " + (amt - bal) + " more");   // action
}

try {
    withdraw(10, 50);
} catch (InsufficientFunds e) {
    System.out.println(e.getMessage());              // need 40 more
}
```

Call `withdraw` without a `try` or without adding `throws` to your own method and the compiler stops you with "unreported exception InsufficientFunds; must be caught or declared to be thrown". Make your custom exception extend `RuntimeException` instead and that requirement disappears.

### finally and try-with-resources

`finally` runs even if the `try` returns early or throws:

```java
static int finallyDemo() {
    try { return 1; }
    finally { System.out.println("finally runs even after return"); }
}
// prints the line, then returns 1
```

For anything that must be closed (files, connections, streams), do not write `finally` by hand. Use **try-with-resources**: any object implementing `AutoCloseable` declared in the parentheses is closed automatically, in *reverse* order, before `catch` and `finally` run.

```java
try (Res r1 = new Res("A"); Res r2 = new Res("B")) {
    r1.use();                                        // throws IllegalStateException("boom")
} catch (IllegalStateException | IllegalArgumentException e) {   // multi-catch: one handler, several types
    System.out.println("caught " + e.getMessage());
} finally {
    System.out.println("finally");
}
// open A, open B, use A, close B, close A, caught boom, finally
```

**Rules and traps**

- Order catch blocks **most specific first**. Put `catch (Exception e)` above `catch (RuntimeException r)` and it will not compile: "exception RuntimeException has already been caught".
- **Never swallow an exception silently** (`catch (Exception e) { }`). At minimum log it. An empty catch is how bugs hide for months.
- Wrap and rethrow to keep the original cause: `throw new RuntimeException("outer", e);`. The inner exception stays available via `getCause()`.
- A `return` inside `finally` overrides any `return` or exception from the `try`. Avoid it.
- Catching `Exception` (or worse `Throwable`) as a habit is lazy and catches things you did not mean to. Catch the narrowest type you can actually handle.
- Throw early with a clear message (`IllegalArgumentException("amount must be positive")`), catch late where you can do something useful.

## 12. enum, record, sealed, var, and the thread keywords

### enum: a fixed set of constants

When a value can only be one of a known list (days, order status, directions), use an `enum` instead of strings or ints. The compiler then rejects typos, and `switch` can tell you if you forgot a case.

```java
enum Level {
    LOW(1), HIGH(3);                         // each constant is an object, built by the constructor below
    private final int weight;
    Level(int w) { this.weight = w; }        // enum constructors are always private
    int weight() { return weight; }
}

Level.HIGH.weight();          // 3
Level.valueOf("LOW");         // Level.LOW  (throws IllegalArgumentException if no such name)
Level.values();               // [LOW, HIGH]
Level.HIGH.ordinal();         // 1  (position, avoid relying on it)

String r = switch (dir) { case NORTH -> "up"; case SOUTH -> "down"; };   // exhaustive, no default needed
```

Enums can have fields, methods, and implement interfaces. They cannot extend a class (they already extend `Enum`) and cannot be extended. `==` works fine for comparing them, and it is the normal way. This is also the shortest thread-safe Singleton (see the patterns guide).

### record: a data class in one line (Java 16+)

A record is a class whose only job is to carry data. The compiler writes the constructor, getters, `equals`, `hashCode` and `toString` for you, and the fields are `final`.

```java
record Pair(int a, int b) {
    Pair {                                   // compact constructor: validation, runs before fields are set
        if (a < 0) throw new IllegalArgumentException("neg");
    }
    int sum() { return a + b; }              // you can still add methods
}

Pair p = new Pair(2, 3);
p.a();                       // 2   accessor is named a(), not getA()
p.sum();                     // 5
System.out.println(p);       // Pair[a=2, b=3]
p.equals(new Pair(2, 3));    // true, compares the fields
```

Use records for DTOs, map keys, return values with several parts and, in the patterns guide, for immutable value objects. Not for entities that change over time, since there are no setters.

### sealed: control who can extend (Java 17+)

Normally anyone can implement your interface. `sealed` with `permits` says "only these classes may". Combined with records and `switch`, the compiler can then check you handled every case.

```java
sealed interface Payment permits Card, Upi {}
record Card(String no) implements Payment {}
record Upi(String id) implements Payment {}

static String pay(Payment p) {
    return switch (p) {                      // no default needed: the compiler knows only Card and Upi exist
        case Card c -> "card " + c.no();
        case Upi u  -> "upi " + u.id();
    };
}
```

Add a third payment type later and every `switch` that forgot it stops compiling. That is the entire point: the compiler finds the places you would otherwise miss. Permitted subclasses must be `final`, `sealed` or `non-sealed`.

### var: let the compiler infer the type (Java 10+)

```java
var map = new HashMap<String, List<Integer>>();   // type is still fixed at compile time, just not written twice
for (var e : map.entrySet()) { }
```

`var` is **not** dynamic typing. It only works for local variables with an initializer (`var x;` and `var x = null;` fail), never for fields, parameters or return types. Use it when the type is obvious from the right-hand side, and skip it when it would make the reader guess.

### The thread and serialization keywords

| Keyword | Applies to | What it does | Typical use |
| --- | --- | --- | --- |
| `synchronized` | Method or block | Only one thread at a time may run it on the same lock (the object, by default) | `count++` shared between threads |
| `volatile` | Field | Every read sees the latest write from any thread. It does **not** make `count++` safe. | A stop flag: `while (running) { ... }` |
| `transient` | Field | Skipped when the object is serialized, comes back as `null` / `0` | Passwords, caches |

The difference between the first two trips most people, so here it is concretely. `count++` is really three steps (read, add, write). Four threads each doing it 100,000 times on a plain `int` lose updates, because two threads read the same value and both write back the same result. `synchronized` fixes that. `volatile` would not, because it only guarantees visibility, not that the three steps happen as one. For simple counters, `AtomicInteger` is the modern answer.

```java
class SafeCounter {
    private int n = 0;
    synchronized void inc() { n++; }         // 4 threads x 100000 calls always ends at 400000
    int get() { return n; }
}

static volatile boolean running = true;      // another thread sets this to false to stop a loop

class User implements Serializable {
    String name = "asha";
    transient String password = "secret";    // after serialize and deserialize: name is asha, password is null
}
```

### The small keywords people forget

| Keyword | Meaning |
| --- | --- |
| `package` / `import` | Folder-like namespace for a class / bring another package's class into scope. `java.lang` is imported automatically. |
| `void` | The method returns nothing |
| `assert` | Sanity check, disabled unless the JVM runs with `-ea`. Never use it for input validation. |
| `native` | Method implemented in C or C++ through JNI. Rarely seen outside the JDK itself. |
| `strictfp` | Forces strict floating point rules. Redundant since Java 17. |
| `goto`, `const` | Reserved words you cannot use. They do nothing. |
| `default` | Two unrelated jobs: the fallback in `switch`, and a method body in an interface (section 7). |

## 13. Confusing pairs, settled

### The four pillars in one breath each

Interviewers open with these, so have a one-sentence answer plus the Java keyword that delivers it.

| Pillar | One sentence | Java keywords |
| --- | --- | --- |
| **Encapsulation** | Bundle data with the methods that use it, and hide the data behind a controlled door. | `private` fields + public methods |
| **Abstraction** | Show *what* something does, hide *how*. Callers depend on the contract, not the details. | `abstract`, `interface` |
| **Inheritance** | A child class reuses and extends a parent's fields and methods. | `extends`, `super` |
| **Polymorphism** | One reference type, many behaviors, picked at run time. | `@Override`, interfaces, `implements` |

**Encapsulation vs abstraction** is the pair people mix up most. Encapsulation is about *protecting data* (private fields, guarded setters). Abstraction is about *hiding complexity* (you call `list.sort()` without knowing the algorithm). One is a lock on the data, the other is a simplified surface.

### Keyword pairs

| Pair | The real difference |
| --- | --- |
| `abstract class` vs `interface` | Abstract class: shared state and code, one parent only, "is a kind of". Interface: a capability contract, many allowed, "can do". |
| Overload vs override | Overload: same name, different parameters, picked at compile time. Override: same signature in a child, picked at run time by the real object. |
| `final` vs `finally` vs `finalize` | `final` locks a variable, method or class. `finally` is the always-runs block after `try`. `finalize()` is a deprecated garbage collector hook, never use it. |
| `throw` vs `throws` | `throw` raises an exception now (a statement). `throws` declares that a method may raise one (a signature). |
| `==` vs `equals()` | `==` compares references (or values for primitives). `equals()` compares meaning, and you must override it yourself. |
| `this` vs `super` | `this` is the current object, `this(...)` calls a sibling constructor. `super` reaches the parent, `super(...)` calls the parent constructor. Both must be the first line of a constructor if used, and only one of them. |
| `static` vs instance | Static: one copy on the class, no `this`. Instance: one copy per object. A static method cannot touch instance members directly. |
| Static nested vs inner class | Static nested needs no outer object. Inner holds a hidden reference to one, so prefer static. |
| Checked vs unchecked exception | Checked: compiler forces catch or `throws` (`IOException`). Unchecked: no forcing, usually a bug (`NullPointerException`). |
| Class vs object | Class: the blueprint, exists in code. Object: one instance built from it with `new`, exists in memory. |
| Reference type vs object type | In `Animal a = new Dog()`, `Animal` is the reference type (what the compiler sees), `Dog` is the object type (what is really there). Overridden methods follow the object. Fields, static methods and overloads follow the reference. |
| Composition vs inheritance | Composition: "has-a", a field holding another object, flexible and swappable. Inheritance: "is-a", tighter coupling to the parent. Prefer composition unless it is a true is-a. |
| `default` (switch) vs `default` (interface) | Same word, unrelated jobs. In `switch` it is the fallback branch. In an interface it marks a method that has a body. |
| `protected` vs package-private | `protected` is package-private **plus** subclasses in other packages. |
| Abstract method vs `default` method | Abstract: no body, implementer must write it. Default: has a body, implementer may override or just inherit it. |
| `Comparable` vs `Comparator` | `Comparable`: the class defines its own natural order via `compareTo` (one order). `Comparator`: a separate object defines an order from outside (as many orders as you like). |
| `String` vs `StringBuilder` | `String` is immutable, every change makes a new object. `StringBuilder` is mutable, use it for building text in loops. |
| Method hiding vs overriding | Static methods and fields are *hidden* (decided by reference type). Instance methods are *overridden* (decided by the object). |

## 14. Recall drill

Cover the answer, say it out loud or type it, then open the toggle. Redo the ones you missed after a day. Reading this guide twice teaches you less than answering these once.

<details><summary>Q1. After <code>new Counter(); new Counter();</code> what does <code>Counter.getTotal()</code> return if <code>total</code> is static and <code>mine</code> is not, and what is <code>mine</code> in each object?</summary>

`2`, and `mine` is `1` in each object. One shared `total` lives on the class, while every object has its own `mine`.

</details>

<details><summary>Q2. <code>Animal</code> and <code>Dog</code> both declare a field <code>name</code> ("animal-field" and "dog-field"). What does <code>Animal a = new Dog(); a.name</code> give?</summary>

`animal-field`. Fields are decided by the reference type (`Animal`), not the real object. Overridden methods follow the object, fields do not.

</details>

<details><summary>Q3. <code>Animal</code> has <code>show(Object)</code> and <code>show(String)</code>. What do <code>a.show("str")</code> and <code>Object obj = "str"; a.show(obj)</code> print?</summary>

`show(String)` then `show(Object)`. Overloads are chosen at compile time from the variable's declared type, even though both hold the same string.

</details>

<details><summary>Q4. <code>Integer i1 = 127, i2 = 127, j1 = 128, j2 = 128;</code> What are <code>i1 == i2</code>, <code>j1 == j2</code> and <code>j1.equals(j2)</code>?</summary>

`true`, `false`, `true`. Java caches Integer objects from -128 to 127, so small ones are the same object. Always compare boxed values with `equals`.

</details>

<details><summary>Q5. A class overrides <code>equals</code> but not <code>hashCode</code>. You add two equal objects to a <code>HashSet</code>. How big is the set and why?</summary>

2, almost always. The default `hashCode` differs per object, so the set looks in different buckets and never even calls `equals`. Equal objects must have equal hash codes.

</details>

<details><summary>Q6. You need <code>Duck</code> to be a <code>Flyer</code> and a <code>Swimmer</code>. Abstract class or interface, and why?</summary>

Interface. A class can extend only one class but implement many interfaces. Choose an abstract class when related classes need to share fields or constructor logic.

</details>

<details><summary>Q7. Both <code>Flyer</code> and <code>Swimmer</code> have <code>default void land()</code>. <code>Duck</code> implements both. What happens, and how do you fix it?</summary>

It does not compile ("types Flyer and Swimmer are incompatible"). Override `land()` in `Duck` and pick explicitly: `Flyer.super.land();` and/or `Swimmer.super.land();`.

</details>

<details><summary>Q8. What does <code>static int f() { try { return 1; } finally { System.out.println("finally"); } }</code> do when called?</summary>

Prints `finally`, then returns `1`. `finally` runs even after a `return`.

</details>

<details><summary>Q9. <code>final List&lt;String&gt; names = new ArrayList&lt;&gt;();</code> Can you call <code>names.add("x")</code>? Can you write <code>names = new ArrayList&lt;&gt;();</code>?</summary>

Yes to `add`, no to reassigning. `final` locks the reference, not the contents of the object.

</details>

<details><summary>Q10. Give one sentence each: <code>abstract class</code> rule, <code>static</code> rule, <code>final</code> rule.</summary>

Abstract: cannot be instantiated, and any abstract method must be implemented by the first concrete subclass. Static: belongs to the class, one shared copy, no `this`. Final: variable cannot be reassigned, method cannot be overridden, class cannot be extended.

</details>

<details><summary>Q11. Which of these combinations does the compiler reject: <code>abstract final</code>, <code>abstract static</code>, <code>abstract private</code>, <code>static final</code>?</summary>

The first three ("illegal combination of modifiers"). `static final` is fine and is how you declare a constant.

</details>

<details><summary>Q12. How do you create an inner class object vs a static nested class object, and which should you default to?</summary>

Inner: `outer.new Inner()`, needs an `Outer` object. Static nested: `new Outer.Nested()`, no outer object. Default to static nested, since inner classes keep a hidden reference to the outer object and can leak memory.

</details>

<details><summary>Q13. Four threads each run <code>count++</code> 100,000 times on a shared <code>int</code>. Does <code>volatile</code> make the total 400,000? What does?</summary>

No. `volatile` only guarantees visibility, and `count++` is read, add, write as three steps. Use `synchronized` on the method, or `AtomicInteger`.

</details>

<details><summary>Q14. <code>Dog() { super("rex"); System.out.println("Dog()"); }</code> and <code>Animal(String n)</code> prints <code>Animal(rex)</code>. What is the output of <code>new Dog()</code>?</summary>

`Animal(rex)` then `Dog()`. The parent constructor always finishes before the child's body runs.

</details>

<details><summary>Q15. One sentence each: <code>throw</code> vs <code>throws</code>, checked vs unchecked.</summary>

`throw` raises an exception right now, `throws` declares in a signature that a method may. Checked exceptions (like `IOException`) must be caught or declared, unchecked ones (`RuntimeException`, `Error`) need not be.

</details>

**What to do next.** Pick the ones you missed and re-read only those sections. Then reopen the design patterns guide: it will read very differently now that `abstract`, `interface`, `static` and `final` are back. Every pattern in it is built from the same three ideas: program to an interface, hide state behind `private`, and prefer composition over inheritance.

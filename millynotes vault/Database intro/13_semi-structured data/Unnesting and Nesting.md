---
order: 42
---


## Joins

- Same nested-loop semantics as SQL!

```sql
-- Dataset Person
{{
  { "name": "Dan",   "phone": "555-123-4567" },
  { "name": "Alvin", "phone": "555-234-5678" },
  { "name": "Magda", "phone": "555-345-6789" }
}}
-- Dataset Orders
{{
  { "pname": "Dan",   "date": 1997, "product": "Furby" },
  { "pname": "Alvin", "date": 2000, "product": "Furby" },
  { "pname": "Alvin", "date": 2012, "product": "Magic8" }
}}
```

```sql
SELECT p.name, p.phone, o.date, o.product
FROM Person AS p, Orders AS o
WHERE p.name = o.pname;

-- Output
/*
{name: Dan, phone: 555-123-4567, date: 1997, product: Furby}
{name: Alvin, phone: 555-234-5678, date: 2000, product: Furby}
{name: Alvin, phone: 555-234-5678, date: 2012, product: Magic8}
*/
```

```
for each object in p:
    for each object in o:
        if WHERE satisfied:
            …
```



## Nested Data

- Two interesting directions
    - nested data → unnested results
    - unnested data → nested results



## Nested Data → Unnested Results

#### Unnesting General Concept

- Semi-structured data often has nested values
- Bring nested data to the "top level"

Nested data:
```
[ [a], [a, b], [ [a, b, c], d ] ]
```

Unnested:
```
[ a, a, b, a, b, c, d ]
```


#### Unnesting Example

```sql
-- Dataset Person
{{
  {
    "name": "Dan", "phone": "555-123-4567",
    "orders": [ { "date": 1997, "product": "Furby" } ]
  },
  {
    "name": "Alvin", "phone": "555-234-5678",
    "orders": [
      { "date": 2000, "product": "Furby" },
      { "date": 2012, "product": "Magic8" }
    ]
  },
  {
    "name": "Magda", "phone": "555-345-6789",
    "orders": []
  }
}}
```

- How do we unnest data
    - SQL++ can unnest and join all at once (built into syntax)

```sql
SELECT p.name, p.phone, p.orders.date, p.orders.product
FROM Person AS p;
-- ERROR
```

- Dereferencing can only be done on objects!

```sql
SELECT p.name, p.phone, o.date, o.product
FROM Person AS p UNNEST p.orders AS o;

-- output
/*
{name: Dan, phone: 555-123-4567, date: 1997, product: Furby}
{name: Alvin, phone: 555-234-5678, date: 2000, product: Furby}
{name: Alvin, phone: 555-234-5678, date: 2012, product: Magic8}
*/
```

- Parent-child join!
- `UNNEST` same as `,`

```sql
SELECT p.name, p.phone, o.date, o.product
FROM Person AS p, p.orders AS o;
```


#### Unnesting Play-by-Play

- In SQL:
    1. Cross Products
    2. Selection filters
    3. …
- SQL++ join proceeds like:
    1. Unnesting
    2. Cross Products
    3. Selection filters
    4. …

```sql
SELECT P.name, O.product
FROM Person AS P UNNEST P.orders AS O
```

For each Person:
- Dan × [Furby] = (Dan, Furby)
- Alvin × [Furby, Magic8] = (Alvin, Furby), (Alvin, Magic8)
- Magda × ∅ = ∅

```sql
{
  "P": {
    "name": "Dan",
    "orders": [ { "product": "Furby" } ]
  },
  "O": { "product": "Furby" }
}
```


#### Artificial Nesting

- Collections can be emulated by strings
    - e.g. Sentence → Collection of words (tokens)
- Unnesting techniques still apply

Nested data:
```
[ "#NoSQL awesome", "In Codd we trust" ]
```

Unnested:
```
[ "#NoSQL", "awesome", "In", "Codd", "we", "trust" ]
```

```sql
-- Dataset Person
{{
  { "name": "Dan",   "desc": "DB_Theory" },
  { "name": "Alvin", "desc": "DB_PL" },
  { "name": "Magda", "desc": "DB_Systems" }
}}
```

```sql
SELECT P.name, field
FROM Person AS P, split(P.desc, "_") AS field

-- Output
/*
{name: Dan, field: DB}
{name: Dan, field: Theory}
{name: Alvin, field: DB}
{name: Alvin, field: PL}
{name: Magda, field: DB}
{name: Magda, field: Systems}
*/
```


#### Unnesting Non-Uniform Data

- What if data is not uniform?

```sql
-- Dataset Person
{{
  {
    "name": "Dan", "phone": "555-123-4567",
    "orders": { "date": 1997, "product": "Furby" }
  },
  {
    "name": "Alvin", "phone": "555-234-5678",
    "orders": [
      { "date": 2000, "product": "Furby" },
      { "date": 2012, "product": "Magic8" }
    ]
  },
  {
    "name": "Magda", "phone": "555-345-6789",
    "orders": []
  }
}}
```

```sql
SELECT p.name, p.phone, o.date, o.product
FROM Person AS p UNNEST p.orders AS o;
```

- Why is this now invalid?
    - can't query an object, only array/multiset!
- Use built-in functions/keywords

```sql
SELECT p.name, p.phone, o.date, o.product
FROM Person AS p,
     (CASE WHEN p.orders IS MISSING THEN []
           WHEN IS_ARRAY(p.orders) THEN p.orders
           ELSE [p.orders] END) AS o;
```

- "LET" is very useful and general purpose

```sql
SELECT Z.name AS province_name,
       (SELECT cities.name FROM cities) AS city_names
FROM world AS X, X.mondial.country AS Y, Y.province AS Z
LET cities = (CASE WHEN Z.city IS MISSING THEN []
                   WHEN is_array(Z.city) THEN Z.city
                   ELSE [Z.city] END)
WHERE Y.name = 'Hungary';
```

- Useful functions
    - `IS_ARRAY(…)`
    - `IS_OBJECT(…)`
    - `IS_BOOLEAN(…)`
    - `IS_STRING(…)`
    - `IS_NUMBER(…)`
    - `IS_NULL(…)`
    - `IS_MISSING(…)`
    - `IS_UNKNOWN(…)`



## Unnested Data → Nested Results

#### Nesting General Concept

- SQL++ is able to return semi-structured data
- Nesting is similar to the grouping process
    - able to return collections of data for each group

Unnested data:
```
[ (x, a), (x, b), (y, a), (y, c), (z, b) ]
```

Nested:
```
[ (x, [a, b]), (y, [a, c]), (z, [b]) ]
```

- Important note: GROUP BY and nesting are different!
    - GROUP BY in SQL++ still obliterates ungrouped or unaggregated fields


#### Nesting Example

```sql
SELECT DISTINCT o.product,
       (SELECT u.pname
        FROM Orders AS u
        WHERE o.product = u.product) AS names
FROM Orders AS o;
```

- Note this would error in SQL

```sql
SELECT DISTINCT o.product, n AS names
FROM Orders AS o
LET n = (SELECT u.pname
         FROM Orders AS u
         WHERE o.product = u.product);

-- Output
/*
{product: Furby, names: [{pname: Dan}, {pname: Alvin}]}
{product: Magic8, names: [{pname: Alvin}]}
*/
```

- Cleaner


#### Nesting Play-by-Play

For each conference, find all people who research the topic

```sql
-- Dataset Interests
{{
  { "pname": "Dan",   "cname": "SIGMOD", "topic": "DB" },
  { "pname": "Dan",   "cname": "SIGACT", "topic": "Theory" },
  { "pname": "Alvin", "cname": "SIGMOD", "topic": "DB" }
}}
```

```sql
SELECT DISTINCT I.cname, people
FROM Interests AS I
LET people = (SELECT VALUE I2.pname
              FROM Interests AS I2
              WHERE I2.topic = I.topic)

-- Output
/*
{cname: SIGMOD, people: [Dan, Alvin]}
{cname: SIGACT, people: [Dan]}
*/
```

- Very readable!



## Takeaways

- Semi-structured data is best for data exchange
- Best practices
    - use SQL++ and other semi-structured native query languages for ad-hoc analysis
        - ever tried doing ctrl-f on JSON data?
    - pay attention to human side of things!
        - most advanced engines like AsterixDB can "run as fast" as a RDBMS
        - like all things in CS, make sure others can understand it!
    - long-term data analysis will benefit from time spent up front to normalize data into a RDBMS

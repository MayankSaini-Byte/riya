---
title: Symptoms or Root Causes? Diagnosing a Business with a Metric Tree
slug: symptoms-or-root-causes-metric-tree
excerpt: Falling sales is a symptom, not a diagnosis. Build a metric tree, find the branch that actually moved, segment before you conclude, and test your root cause against every other symptom it should explain.
tags: Data, Business Analytics, Strategy
author: Binary Minds
publishedAt: 2026-11-30T09:10:00.000Z
---

"Sales are flat" is where an analysis starts, not where it ends. Flat sales, falling margins and unhappy customers are **symptoms**: things you can see in the numbers. A **root cause** is the underlying reason that produces them. Recommendations aimed at symptoms buy time; recommendations aimed at causes change the trend.

This Mind gives you a repeatable way to get from one to the other.

## Symptom, cause, or just a number?

A quick test for anything you find:

- **Symptom**: it describes *what* is happening. "Repeat customers fell from 30% to 20%."
- **Cause**: it explains *why*, and if you fixed it, several symptoms would improve together. "Customers no longer have a reason to come back between big occasions."
- **Noise**: it moved, but it does not connect to anything else and may just be variation.

> [!success] A strong root cause explains several symptoms at once. If your "cause" explains only one number, it is probably another symptom.

## Step 1: Build a metric tree

A metric tree breaks a headline number into the pieces that multiply to make it. For a retailer, revenue is a good place to start:

```text
Revenue
├── Number of customers
│   ├── New customers
│   └── Returning customers
├── Orders per customer
└── Value per order
    ├── Items per order
    └── Price actually paid per item
        ├── Full (list) price
        └── Discount: how often × how deep
```

The same tree as formulas:

```text
Revenue             = Customers × Orders per customer × Value per order
Orders per customer = Orders ÷ Customers
Value per order     = Revenue ÷ Orders
                    = Items per order × Price paid per item
Price paid per item = Full price × (1 − average discount)
Gross margin %      = (Revenue − Cost of goods) ÷ Revenue
```

Profit adds a second tree: revenue minus product cost, minus returns and the cost of handling them, minus discounts. Write your tree down before touching the data. It tells you which numbers you need to compute.

## Step 2: Find the branch that moved

Compute each branch for every year and look for the one whose change best explains the headline. Start with two totals per year, then divide:

```python
# Total revenue and total orders per year (weighted, see "Honest Totals")
yearly = orders.groupby("year")[["revenue_w", "weight"]].sum()
yearly = yearly.rename(columns={"revenue_w": "revenue", "weight": "orders"})

# Value per order = Revenue ÷ Orders
yearly["value_per_order"] = yearly["revenue"] / yearly["orders"]

print(yearly)
```

For the number of customers, use the customer table if the dataset has one, and then work out orders per customer with the formula above. To see which branch moved most, compare each year with the one before: `(this year − last year) ÷ last year`.

Reading the result: if orders kept rising but value per order fell, the story is about what people buy and pay, not about reach. If customers rose but orders per customer fell, the story is about loyalty.

> [!warning] Growth can hide decline. A business that keeps opening stores can grow revenue while each store, and each customer, becomes less valuable. Always compute "per store" and "per customer" versions of the headline.

## Step 3: Segment before you conclude

Totals can mislead when the mix changes. Split every important metric by the dimensions you have: channel, city, age band, new versus returning customers, product category.

A made-up example of why this matters. Suppose overall return rate rises from 10% to 15%. Split by channel:

- Store returns: 5% both years
- Online returns: 25% both years
- Online share of orders: 25% then 50%

Nothing got worse within either channel. The total rose because the mix shifted toward the channel with more returns. The cause is in the *mix*, and so is the fix.

```text
Overall return rate = (store share × store rate) + (online share × online rate)
Year 1: (75% × 5%) + (25% × 25%) = 3.75% + 6.25%  = 10%
Year 2: (50% × 5%) + (50% × 25%) = 2.5%  + 12.5%  = 15%
```

To check this in your own data, add up returned and total weights by year **and** channel, then divide:

```python
orders["returned_w"] = orders["weight"] * (orders["returned"] == 1)

by_channel = orders.groupby(["year", "channel"])[["returned_w", "weight"]].sum()
by_channel["return_rate"] = by_channel["returned_w"] / by_channel["weight"]
print(by_channel)
```

## Step 4: Measure loyalty properly

Repeat behaviour is often where root causes show up first. Two useful measures:

- **Repeat rate**: share of customers with two or more orders in a period.
- **Cohort retention**: of customers who first bought in a given period, how many came back later.

```text
Repeat rate      = Customers with 2+ orders ÷ All customers
Cohort retention = Customers from a cohort who bought again ÷ Customers in that cohort
```

If your dataset has a customer table with an "orders in the year" column, the repeat rate is one comparison and one average:

```python
customers = pd.read_excel("dataset.xlsx", sheet_name="customers")

customers["is_repeat"] = customers["orders_in_year"] >= 2
print(customers.groupby("year")["is_repeat"].mean())
```

(`mean()` of a True/False column is the share that are True. If customer rows carry weights, weight them the same way as orders.)

A falling repeat rate while new customers keep arriving usually means the brand is good at first impressions and weak at giving people a reason to return.

## Step 5: Look for the "why" in other tables

Numbers tell you *where*; the other evidence tells you *why*. Line up what you found against:

- **Product data**: which items sell at full price, which only sell on discount, how fast the range changes.
- **Customer data**: who is joining, who is leaving, how often each group buys.
- **Survey results**: how perception moved between two survey years. Compare the same statement across years, not different statements.
- **Customer quotes**: use them as illustrations of a pattern the numbers already show, never as the only proof.

Then ask "why?" repeatedly. Each answer should be supported by a number or a quote, not by a guess.

## Step 6: Test your root cause

Before you commit, check your explanation against every symptom:

- Does it explain the revenue trend **and** the margin trend **and** the loyalty trend?
- Does it fit the segments, or only the total?
- Is there an alternative explanation that fits equally well? If so, say so and explain why you prefer yours.
- What would you expect to see if you were wrong? Look for it.

## Label your assumptions

Every analysis has gaps. Write them down plainly:

- "We assume the survey sample represents current customers."
- "We could not separate returns caused by fit from returns caused by expectation; we would want order-level reasons for that."

Naming an assumption is a strength, not a weakness. It shows you know the limits of your evidence.

## Quick recap

- Symptoms describe what; causes explain why and connect several symptoms.
- Break the headline into a metric tree and find the branch that moved.
- Segment before you conclude; mix shifts can create trends that do not exist inside any group.
- Measure loyalty with repeat rates and cohorts.
- Use surveys and quotes to explain patterns the numbers show.
- Test the cause against every symptom and label your assumptions.

?? Overall return rate rises, but the return rate inside each channel stays the same. What is the most likely explanation?
- [ ] Product quality fell everywhere
- [x] The mix of orders shifted toward the channel with more returns
- [ ] The data must be wrong
- [ ] Customers became more demanding in every channel
=> If no group changed but the total did, the weights of the groups changed. That is a mix shift, and it points to a different fix than a quality problem would.

?? A neighbourhood café (a made-up example) sees fewer morning visits, more customers using discount coupons, and lower spend per visit. Which of these is a root cause rather than a symptom?
- [ ] Morning visits fell by a fifth
- [ ] More customers pay with a coupon
- [x] A new kiosk next to the bus stop now serves commuters faster, so the café only wins them back with coupons
- [ ] Average spend per visit dropped
=> The other three options describe what the numbers did. The third explains why all of them moved together, and addressing it would move all of them.

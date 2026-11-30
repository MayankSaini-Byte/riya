---
title: Honest Totals: Reading a Business Dataset with Sample Weights
slug: honest-totals-sample-weights
excerpt: Most business datasets you are handed are samples, not the whole company. Learn how weights turn sample rows into company-level numbers, why shares must be weighted too, and the checks that stop a wrong total reaching your slides.
tags: Data, Business Analytics, Tutorial
author: Binary Minds
publishedAt: 2026-11-30T09:00:00.000Z
---

You open a business dataset, sum the revenue column, and get a number that looks nothing like the company's annual report. Nothing is broken. You are looking at a **sample**: a manageable set of rows that stands in for millions of real transactions. To get back to company-level numbers, each row carries a **weight** that says how many real orders it represents.

This Mind is about reading that kind of data honestly: totals, shares and rates that you can defend in front of a judge or a manager.

## Why datasets come as samples

A real retailer may process millions of orders a year. Sharing all of them is slow, heavy and often unnecessary. A well-built sample keeps the shape of the business while staying small enough to open in a spreadsheet.

The catch: some kinds of rows are sampled more heavily than others. A sample might keep every rare online return but only one in fifty ordinary store orders. If you count rows directly, the rare cases look far more common than they are.

> [!info] A weight answers one question: "How many real records does this row stand for?" A row with weight 40 represents 40 orders like it.

## The formulas

Everything in this Mind comes down to four formulas. Σ means "add up over all rows".

```text
Company revenue  = Σ (sold value × weight)
Real orders      = Σ weight
Share of orders  = Σ (weight of matching rows) ÷ Σ weight
Share of revenue = Σ (sold value × weight of matching rows) ÷ Σ (sold value × weight)
```

"Matching rows" means the rows you are counting: online orders, discounted orders, returned orders, and so on.

## The one rule: weight before you add

Every total you report should be a **weighted** total. In Python, that is one multiplication before you add up.

```python
import pandas as pd

orders = pd.read_excel("dataset.xlsx", sheet_name="orders")

# Step 1: what each row is worth at company level
orders["revenue_w"] = orders["sold_value"] * orders["weight"]

# Step 2: add it up for each year
print(orders.groupby("year")["revenue_w"].sum())
```

Counting works the same way. The number of real orders is the **sum of the weights**, not the number of rows:

```python
print(orders.groupby("year")["weight"].sum())
```

Column names differ between datasets. Always read the data dictionary first and find out which column is the weight.

## Shares and rates need weights too

This is where most mistakes happen. Suppose you want the share of orders placed online. Counting online rows and dividing by all rows gives you the share of **sample rows** that are online, which is not the same thing.

Use the share-of-orders formula instead: add up the weights of online rows, then divide by all the weights.

```python
# Step 1: weight only on online rows, 0 elsewhere
orders["online_w"] = orders["weight"] * (orders["channel"] == "Online")

# Step 2: add both up by year
yearly = orders.groupby("year")[["online_w", "weight"]].sum()

# Step 3: divide
yearly["online_share"] = yearly["online_w"] / yearly["weight"]
print(yearly)
```

The same three steps work for any "percentage of orders" metric: share sold at a discount, return rate, share of customers in an age band. Only the condition in step 1 changes.

If a share is measured in **money**, use the share-of-revenue formula. For "share of revenue sold below full price":

```python
orders["discounted_w"] = orders["revenue_w"] * (orders["on_discount"] == 1)

yearly = orders.groupby("year")[["discounted_w", "revenue_w"]].sum()
yearly["discounted_share"] = yearly["discounted_w"] / yearly["revenue_w"]
```

> [!warning] Order share and revenue share answer different questions. "40% of orders were discounted" and "40% of revenue was discounted" can both be true of different businesses. State which one you mean on every chart.

## The average-of-percentages trap

Imagine two stores (a made-up example):

- Store A: 900 orders, 10% returned
- Store B: 100 orders, 50% returned

The average of the two percentages is 30%. The true return rate is (90 + 50) / 1,000 = **14%**. The small store pulls the simple average far away from reality.

The fix is always the same: **divide totals, do not average ratios**. Add up the tops, add up the bottoms, then divide once.

```text
Wrong:  (10% + 50%) ÷ 2               = 30%
Right:  (90 + 50) ÷ (900 + 100)       = 140 ÷ 1,000 = 14%
```

## Partial years

Datasets often stop part-way through the current year. A year that covers January to August cannot be compared directly with a full year. Two common approaches:

- **Annualise**: scale the partial year to twelve months. If the dataset already does this through its weights, do not scale it a second time.
- **Compare like with like**: compare January to August of this year with January to August of last year.

Be careful with seasonal businesses. If most sales happen in October and November, eight months scaled up by 12/8 will understate the year. Say which method you used and why.

> [!success] Write the method under the chart in one line, for example: "Revenue is weighted to company level; 2026 is annualised as provided in the dataset."

## The same thing in Excel

You do not need Python for any of this. Add one helper column, then use `SUMIFS`.

```text
1. New column "Revenue W" (row 2, copy down):   = SoldValue × Weight
   e.g.  =F2*G2

2. Company revenue for 2025:
   =SUMIFS(RevenueW, Year, 2025)

3. Real orders in 2025:
   =SUMIFS(Weight, Year, 2025)

4. Share of 2025 orders that were online:
   =SUMIFS(Weight, Year, 2025, Channel, "Online") / SUMIFS(Weight, Year, 2025)
```

Here `RevenueW`, `Weight`, `Year` and `Channel` stand for those columns (select the column, or give it a name). A pivot table works too: put "Year" in rows and the **sum** of "Revenue W" in values.

## Check your totals before you trust them

Before any number goes into a report, reconcile it with something you already know.

- If the case material publishes a yearly revenue or a share, your weighted figure should land close to it.
- If it does not, find out why before moving on. The usual causes are a missed weight, a filter left on, or double-counting the partial-year scaling.
- Keep a small "checks" table in your workings: your number, the published number, the difference.

A judge who sees that you reconciled your totals trusts every number that follows.

## Quick recap

- Sample rows are not the company. Multiply by the weight before you add.
- Counts are sums of weights; shares are weighted numerators over weighted denominators.
- Divide totals; never average percentages.
- Treat partial years explicitly and say how.
- Reconcile with published figures and show the check.

?? A sample has 2 online rows with weight 10 each and 3 store rows with weight 30 each. What share of real orders is online?
- [ ] 40%, because 2 of the 5 rows are online
- [x] About 18%, because online is 20 of 110 real orders
- [ ] 50%, because there are two channels
=> Real orders are the sum of weights: online 2 × 10 = 20, store 3 × 30 = 90, total 110. 20 / 110 ≈ 18%. Counting rows gives 40%, which only describes the sample.

?? Which of these should you do before reporting a share of revenue? Select all that apply.
- [x] Weight each row's revenue before summing
- [x] Divide the weighted part by the weighted total
- [ ] Average each store's percentage
- [x] Say whether the share is of orders or of revenue
=> Weight, then divide totals once, and label the base. Averaging per-store percentages lets small stores distort the result.

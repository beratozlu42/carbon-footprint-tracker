# Personal Carbon Footprint Tracking and Reduction Recommendation System

## 1. Project Overview

This bachelor thesis project aims to develop a web-based system that
helps users estimate, monitor, and reduce their personal carbon
footprint.

Users will be able to enter information about their daily activities,
such as transportation, household energy consumption, food, travel, and
shopping. Based on this information, the system will calculate estimated
carbon dioxide equivalent emissions (CO₂e) using predefined emission
factors.

The application will present the results through an interactive
dashboard, allowing users to view their daily, monthly, and
category-based emissions. In addition, the system will provide
personalized recommendations that may help users reduce their estimated
carbon footprint.

The project will combine theoretical research on carbon footprint
calculation and sustainability with the practical development and
evaluation of a full-stack web application.

## 2. Aim

The aim of this project is to design and develop a web-based information
system for personal carbon footprint tracking and reduction
recommendations.

## 3. Objectives

The main objectives of the project are:

1.  To investigate existing methods and emission factors used for
    personal carbon footprint estimation.
2.  To identify the main activity categories that contribute to an
    individual's carbon footprint.
3.  To design a user-friendly web application for entering and managing
    personal activity data.
4.  To implement a calculation engine for estimating CO₂e emissions.
5.  To develop a dashboard for displaying emission totals, trends, and
    category-based statistics.
6.  To implement a recommendation mechanism that suggests possible
    carbon footprint reduction actions.
7.  To store and manage user data securely in a relational database.
8.  To test the functionality, performance, and usability of the
    developed system.
9.  To evaluate the usefulness and limitations of the proposed solution.

## 4. Research Question

### Main Research Question

> How can a web-based information system help users monitor and reduce
> their personal carbon footprint?

### Possible Sub-Questions

-   Which daily activity categories should be included in a personal
    carbon footprint tracking system?
-   Which emission factors and calculation methods are suitable for
    estimating personal CO₂e emissions?
-   How can carbon footprint data be presented clearly through a
    web-based dashboard?
-   How can a recommendation mechanism provide useful and understandable
    reduction suggestions?
-   What are the main limitations of estimating personal carbon
    emissions through user-provided data?

## 5. Main System Features

### 5.1 User Management

-   User registration and login
-   User profile management
-   Personal sustainability goals
-   Secure access to personal data

### 5.2 Activity Tracking

Users will be able to record activities such as:

-   Transportation distance and transport type
-   Household electricity and heating consumption
-   Food-related activities
-   Flights and other travel
-   Shopping and consumption-related activities

### 5.3 Carbon Footprint Calculation

The system will calculate estimated emissions using activity data and
predefined emission factors.

For example:

``` text
Estimated emissions = Activity amount × Emission factor
```

The system will display results in kilograms of carbon dioxide
equivalent (kg CO₂e).

### 5.4 Dashboard and Reports

The dashboard may include:

-   Total daily emissions
-   Total monthly emissions
-   Emissions by category
-   Historical emission trends
-   Comparison with personal goals
-   Visual charts and summary cards

### 5.5 Reduction Recommendations

The system will generate practical recommendations based on the user's
activity data.

For example:

-   Use public transportation instead of a private car for selected
    journeys.
-   Reduce unnecessary electricity consumption.
-   Choose lower-emission transportation options.
-   Set a monthly carbon reduction target.

The recommendations will be based on predefined rules and calculated
user data. A complex artificial intelligence model will not be required
for the initial version.

## 6. Proposed Technologies

The following technologies may be used:

-   **Frontend:** Next.js, React, and Tailwind CSS
-   **Backend:** Next.js API routes or a separate Node.js backend
-   **Database:** PostgreSQL
-   **ORM:** Prisma
-   **Authentication:** NextAuth.js or another suitable authentication
    solution
-   **Charts:** Recharts or a similar charting library
-   **Containerization:** Docker
-   **Version Control:** Git and GitHub

The final technology selection may be adjusted according to the
supervisor's recommendations and project requirements.

## 7. Methodology

The project will follow a practical software development process
consisting of the following stages:

1.  **Literature Review**\
    Research personal carbon footprint calculation methods,
    sustainability concepts, and existing digital solutions.

2.  **Requirements Analysis**\
    Identify the target users, system requirements, use cases, and
    functional requirements.

3.  **System Design**\
    Design the application architecture, database structure, user
    interface, and calculation workflow.

4.  **Implementation**\
    Develop the frontend, backend, database, carbon calculation engine,
    dashboard, and recommendation mechanism.

5.  **Testing**\
    Perform functional testing, calculation testing, usability testing,
    and basic performance testing.

6.  **Evaluation**\
    Evaluate whether the system meets its objectives and discuss its
    limitations.

7.  **Documentation**\
    Prepare the bachelor thesis describing the theoretical background,
    development process, implementation, testing, and results.

## 8. Expected Results

The expected result is a functional web-based application that allows
users to:

-   Record and manage personal activity data.
-   Estimate their personal carbon footprint.
-   View emissions by day, month, and category.
-   Track progress toward personal sustainability goals.
-   Receive practical recommendations for reducing emissions.

The project is also expected to demonstrate how web-based information
systems can support sustainability awareness and personal
decision-making.

## 9. Project Scope

The first version of the system will focus on estimated emissions based
on user-provided data and predefined emission factors.

The following features are outside the initial scope:

-   Real-time IoT sensor integration
-   Automatic access to users' bank or transport accounts
-   Advanced machine learning models
-   Official environmental certification
-   Exact measurement of an individual's total carbon footprint

The system will provide estimates rather than scientifically exact
measurements. The selected emission factors, assumptions, and
limitations will be documented in the thesis.

## 10. Suggested Thesis Structure

1.  Introduction
2.  Theoretical Background
3.  Analysis of Existing Solutions
4.  Requirements Analysis
5.  System Design
6.  System Implementation
7.  Testing and Evaluation
8.  Results and Discussion
9.  Conclusions
10. References
11. Appendices

## 11. Suggested Thesis Title

**Development of a Web-Based Personal Carbon Footprint Tracking and
Reduction Recommendation System**


## 12. Low-Effort Data Entry and User Experience

A key problem addressed by the system is the amount of effort required from users to regularly record their activities.

A system that requires users to manually enter every journey, meal, and energy-related activity every day may become inconvenient and reduce long-term usage. Therefore, the application will be designed around **low-effort tracking**.

### 12.1 Default and Recurring Habits

Users will be able to define recurring activities and habits.

For example:

```text
Car: 15 km, Monday-Friday
University commute: Public transport
Average daily electricity use: 8 kWh
```

The system can use these habits to create estimated daily records automatically.

Users will not need to enter the same information every day.

### 12.2 Quick Daily Input

Instead of requiring detailed forms, users can make quick adjustments to their automatically generated daily data.

For example:

```text
Today's transportation

○ Normal
○ Less than usual
○ More than usual
○ Did not use
```

A user can therefore record a normal day in a few seconds and only provide additional information when their activities differ from their usual habits.

### 12.3 Different Levels of Input

The system will support three levels of data entry:

1. **Automatic estimation**  
   The system uses the user's recurring habits and previous information.

2. **Quick adjustment**  
   The user selects options such as Normal, Less, More, or None.

3. **Detailed input**  
   Users who want more accurate estimates can manually enter exact distances, quantities, or other information.

This approach allows casual users to track their footprint with minimal effort while still providing detailed controls for users who want greater accuracy.

## 13. AI-Assisted Data Entry

An optional AI-assisted input feature will be investigated to further reduce manual data entry.

The AI will not directly calculate the final carbon footprint. Instead, it will help identify and structure activity data, while the application's own calculation engine will use predefined emission factors to calculate CO₂e.

### 13.1 Food Photo Recognition

Users will be able to upload or take a photograph of a meal.

The image will be processed by a suitable computer vision or multimodal AI model to identify possible food items and estimate approximate portions.

For example:

```text
Food photo
    ↓
AI vision analysis
    ↓
Chicken: ~150 g
Rice: ~200 g
Vegetables: ~100 g
    ↓
Emission-factor database
    ↓
Carbon calculation engine
    ↓
Estimated CO₂e
```

The result will be presented as an estimate rather than an exact measurement because food composition, production methods, ingredients, and portion sizes can vary.

### 13.2 Natural Language Input

Users may also be able to describe their activities using normal language.

For example:

> "I drove 20 km to work and had a chicken sandwich for lunch."

The AI-assisted input layer could extract:

```text
Transportation:
20 km by car

Food:
Chicken sandwich
```

The extracted information would then be reviewed or confirmed by the user before being added to the carbon footprint calculation.

### 13.3 AI-Assisted Recommendations

The system may use the user's historical activity data to generate personalized sustainability recommendations.

For example:

> Your transportation emissions increased this month compared with your previous month.

or:

> Replacing two weekly car trips with public transportation could reduce your estimated monthly emissions.

Recommendations should be presented as estimates based on the available data rather than as scientifically exact predictions.

## 14. AI Architecture Principle

The project will separate AI-assisted recognition from the actual carbon calculation.

The proposed architecture is:

```text
User
  ↓
AI-assisted input
  ↓
Recognized activity data
  ↓
User confirmation / correction
  ↓
Carbon calculation engine
  ↓
Emission-factor database
  ↓
CO₂e result
  ↓
Dashboard and recommendations
```

This separation is important because the AI model will be responsible for **recognizing or extracting information**, while the application's calculation engine will be responsible for **transparent and reproducible carbon calculations**.

This also makes it possible to evaluate the accuracy of the AI component separately from the accuracy of the carbon calculation.

## 15. Updated Research Focus

The addition of low-effort and AI-assisted input introduces an additional research focus:

> **How can automated and AI-assisted data entry reduce the user effort required for personal carbon footprint tracking while maintaining useful emission estimates?**

Possible additional research questions include:

- How much manual effort is required by traditional carbon footprint tracking methods?
- Can recurring habits and quick input reduce the amount of daily user interaction?
- How accurately can an AI system identify food items from meal photographs?
- How useful is natural language input for recording everyday activities?
- How do users perceive AI-assisted carbon footprint tracking?
- What are the limitations and uncertainties of AI-based activity recognition?

## 16. Updated Project Scope

The core application will remain functional without AI. AI-assisted features will be treated as an enhancement to reduce user effort.

The minimum viable system will include:

- User accounts
- Recurring habits
- Quick daily input
- Manual detailed input
- Carbon footprint calculation
- Emission-factor database
- Dashboard and history
- Sustainability goals
- Basic recommendations

AI-assisted features may then include:

- Food image recognition
- Natural language activity input
- AI-assisted personalized recommendations

This scope allows the project to remain achievable even if the AI components require more development or testing than expected.

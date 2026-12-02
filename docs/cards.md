ELEMENT CLASH — Complete Card System Redesign & Implementation


Project Objective


Redesign and implement a comprehensive, modular, dynamic collectible card system for ELEMENT CLASH.


The game should combine the visual appeal of premium fantasy trading card games with the flexibility of RPG character building and card customisation.


The card system must support:


Multiple card families and subtypes.
Elemental identities.
Different rarity levels.
Type-specific attributes and statistics.
Modular abilities and passive effects.
Dynamic card rendering and visual themes.
Predefined collectible cards.
Player customisation and upgrades.
Card evolution and fusion architecture.
Card collection and card workshop interfaces.
IMPORTANT SCOPE RESTRICTION: Work exclusively on the card system. Do not redesign, replace or modify existing battle mechanics, combat rules, AI, matchmaking, navigation or unrelated game features. Preserve compatibility with existing gameplay and existing card data.


---


1. CARD ARCHITECTURE


Create a modular card architecture with four independent layers.


A. Card Identity


Unique card ID
Card name
Description
Main card type
Subtype
Element
Rarity
Faction
Tags
B. Gameplay Data


Type-specific attributes
Offensive statistics
Defensive statistics
Resource costs
Abilities
Passive abilities
Status effects
Elemental affinities
Strengths and weaknesses
C. Progression Data


Level
Experience
Evolution stage
Upgrade history
Mastery
Customisation data
D. Visual Data


Artwork
Artwork positioning
Card frame
Element theme
Rarity finish
Background
Border effects
Animation effects
Visual variants
Keep all four layers independent.


Changing artwork, card frame, rarity appearance or visual effects must never directly change gameplay statistics.


---


2. CARD TYPES


Implement six primary card families.


A. CHARACTER CARDS


Represent playable characters, creatures and warriors.


Subtypes:


Warrior
Mage
Assassin
Guardian
Healer
Beast
Dragon
Attributes:


Health
Attack
Defense
Speed
Accuracy
Critical Chance
Critical Damage
Evasion
Aura
Aura Regeneration
Physical Resistance
Magical Resistance
Elemental Resistance
Support:


Active abilities
Passive abilities
Character progression
Evolution
Elemental strengths and weaknesses
B. SPELL CARDS


Represent magical actions and effects.


Subtypes:


Attack
Healing
Buff
Debuff
Control
Summoning
Counter
Utility
Attributes:


Aura Cost
Damage
Healing Power
Target
Target Count
Range
Duration
Accuracy
Critical Chance
Effect Type
C. EQUIPMENT CARDS


Represent items equipped by characters.


Subtypes:


Weapon
Armour
Helmet
Accessory
Artifact
Attributes:


Equipment Slot
Attack Modifier
Defense Modifier
Health Modifier
Speed Modifier
Durability
Special Effects
Character Restrictions
D. RELIC CARDS


Represent passive objects that influence gameplay.


Subtypes:


Offensive
Defensive
Elemental
Resource
Utility
Attributes:


Passive Effect
Trigger Condition
Charges
Duration
Aura Modifier
Elemental Synergy
Stat Modifiers
E. FIELD CARDS


Represent environmental conditions.


Subtypes:


Weather
Terrain
Elemental Zone
Hazard
Attributes:


Environment Effect
Duration
Elemental Modifier
Global Effect
Trigger Condition
Affected Targets
F. TRAP CARDS


Represent hidden or reactive effects.


Subtypes:


Damage
Counter
Immobilize
Debuff
Defensive
Attributes:


Trigger Condition
Activation Cost
Damage
Effect
Duration
Charges
Target
Treat Summoning as a mechanic or spell subtype rather than a separate primary card family. Summoned units can use character templates.


---


3. ELEMENTAL SYSTEM


Implement five initial affinities:


1. Fire
2. Water
3. Earth
4. Air
5. Neutral


Each element must have:


Unique colour palette.
Element icon.
Visual texture.
Frame treatment.
Artwork theme.
Ability associations.
Elemental strengths and weaknesses.
Resistance modifiers.
Synergy combinations.
Suggested identities:


Fire:
Aggression, burn, explosions, destruction and damage amplification.


Water:
Adaptation, healing, freezing, cleansing and control.


Earth:
Endurance, armour, fortification, protection and stability.


Air:
Agility, speed, evasion, displacement and chain attacks.


Neutral:
Universal abilities, balanced attributes and non-elemental effects.


Create a configurable elemental synergy system.


Examples:


Fire + Air = Firestorm.
Water + Earth = Mudslide.
Water + Air = Frost Cyclone.
Fire + Water = Steam Explosion.
Do not hardcode elemental combinations into the card rendering system.


Keep elemental gameplay definitions separate from visual definitions.


---


4. ATTRIBUTE SYSTEM


Create a central attribute registry.


Group attributes into:


Core Attributes


Health
Attack
Defense
Speed
Accuracy
Critical Chance
Critical Damage
Evasion
Aura
Aura Regeneration
Offensive Attributes


Physical Damage
Magical Damage
Piercing
Lifesteal
Splash Damage
Chain Damage
Damage Over Time
Armor Break
Execution
Counter Damage
Defensive Attributes


Physical Resistance
Magical Resistance
Elemental Resistance
Shield
Regeneration
Damage Reflection
Fortification
Debuff Resistance
Cleanse
Revival
Additional Attributes


Duration
Range
Charges
Durability
Aura Cost
Target Count
Effect Strength
Cooldown
Rules:


Attributes must be configurable.
Different card types must use different attribute schemas.
Do not force every card to have every attribute.
Optional attributes should be omitted when not applicable.
Support percentage, integer, decimal and boolean attribute values where appropriate.
Implement attribute validation and sensible limits.
---


5. MODULAR ABILITY SYSTEM


Create reusable abilities instead of implementing every ability as a separate hardcoded card function.


Each ability must support:


Trigger


On Attack
On Damage
On Turn Start
On Turn End
On Death
On Summon
On Healing
On Critical Hit
On Status Effect
Manual Activation
Condition


Health Below Percentage
Health Above Percentage
Aura Threshold
Specific Element
Specific Card Type
Enemy Status
Ally Status
Turn Number
Random Chance
Target


Self
Single Enemy
All Enemies
Single Ally
All Allies
Battlefield
Random Target
Effect


Damage
Healing
Shield
Buff
Debuff
Burn
Poison
Freeze
Stun
Silence
Root
Lifesteal
Reflect
Summon
Cleanse
Revive
Modifiers


Percentage
Multiplier
Duration
Stacking
Effect Strength
Critical Scaling
Elemental Scaling
Support multiple abilities on a single card.


Each ability should have:


Unique ID
Name
Description
Icon
Trigger
Conditions
Target
Effects
Modifiers
Aura Cost
Cooldown
Duration
Build a reusable status-effect registry.


---


6. DYNAMIC CARD DESIGN ENGINE


This is one of the most important features.


Create a universal card renderer with modular visual components.


The renderer must dynamically change its presentation based on:


Card type
Subtype
Element
Rarity
Artwork
Ability configuration
Visual variant
Shared Card Components


Card Frame
Header
Name
Element Emblem
Rarity Indicator
Artwork Container
Type Indicator
Attribute Section
Ability Section
Description
Footer
Collection ID
Type-Specific Layouts


Character:
Large character artwork, health, attack, defense, speed, ability panels.


Spell:
Spell illustration, aura cost, target, damage/healing, effect description and duration.


Equipment:
Weapon or armour illustration, equipment slot, stat modifiers and restrictions.


Relic:
Central artifact artwork, passive effect, trigger and charges.


Field:
Wide environmental illustration, environmental effects, elemental modifiers and duration.


Trap:
Trap illustration, trigger condition, effect, cost and charges.


Do not force all card types into identical layouts.


Create a shared frame and reusable components, but allow individual card families to define their own layout composition.


---


7. ELEMENTAL VISUAL THEMES


Create a theme registry.


Fire:


Ember textures
Molten metallic borders
Flame accents
Warm atmospheric lighting
Water:


Glass-like borders
Flowing liquid textures
Blue and cyan accents
Ice and water particles
Earth:


Stone textures
Engraved metallic details
Crystals
Natural earthy accents
Air:


Wind trails
Silver metallic frames
Clouds
Atmospheric particles
Neutral:


Dark steel
Muted metallic accents
Minimal elemental decoration
Elemental themes must be reusable across all card families.


---


8. RARITY SYSTEM


Implement six rarity levels.


Common:
Simple matte frame.


Uncommon:
Engraved border accents.


Rare:
Metallic frame and enhanced artwork presentation.


Epic:
Ornate borders, glowing details and special accents.


Legendary:
Premium animated foil, intricate frame and distinctive effects.


Mythic:
Unique frame, cinematic treatment and exclusive visual effects.


Rarity should control:


Frame design
Border treatment
Visual finish
Animation eligibility
Cosmetic effects
Collectibility
Rarity must not automatically determine card strength.


Separate cosmetic rarity from gameplay balancing.


---


9. CARD WORKSHOP


Build a complete card creation and editing interface.


The workshop should use a multi-panel design.


Left Panel


Card type
Subtype
Element
Rarity
Faction
Centre Panel


Live card preview
Real-time updates
Zoom
Rotate or inspect where appropriate
Mobile preview
Right Panel


Attributes
Abilities
Passive effects
Resource costs
Conditions
Modifiers
Bottom Panel


Artwork selection
Artwork positioning
Frame selection
Background
Rarity effects
Visual customisation
Workshop Navigation


1. Identity
2. Attributes
3. Abilities
4. Artwork
5. Appearance
6. Balance
7. Save


The editor must dynamically display only the relevant attributes and settings for the selected card type.


For example:


Character reveals combat attributes.
Spell reveals targeting and effect settings.
Equipment reveals slots and stat modifiers.
Relic reveals passive triggers.
Field reveals environment settings.
Trap reveals activation conditions.
Support:


Creating new custom cards.
Editing existing cards.
Duplicating cards.
Saving drafts.
Previewing cards.
Validating configurations.
Importing and exporting card data.
---


10. CARD PROGRESSION


Support a progression architecture for predefined and player-owned cards.


Leveling


Experience
Level
Stat progression
Level limits
Upgrading


Individual attribute upgrades
Ability upgrades
Upgrade costs
Evolution


Multiple evolution stages
New visual appearance
Additional abilities
Stat redistribution
Evolution requirements
Awakening


Advanced ability unlocks
Special visual treatment
Unique passive abilities
Fusion


Compatible card combinations
Resource requirements
Resulting card configuration
Fusion history
Mastery


Card usage progression
Mastery levels
Cosmetic rewards
Optional mastery abilities
Keep progression rules separate from base card definitions.


A player-owned card instance must not modify the global base card definition.


---


11. CARD COLLECTION


Create a card collection interface.


Features:


Grid-based card gallery.
Card search.
Filter by element.
Filter by type.
Filter by rarity.
Filter by subtype.
Filter by level.
Sort by power.
Sort by rarity.
Sort by name.
Favourite cards.
Card details.
Card comparison.
Upgrade actions.
Evolution actions.
Duplicate management.
Collection completion statistics.
Use responsive card grids.


Card previews should remain visually readable on mobile devices.


---


12. CARD BALANCING AND VALIDATION


Implement a configurable balance system.


Attribute Budget


Each card template should have a configurable stat budget.


Players must make trade-offs when distributing attributes.


Ability Budget


Estimate ability strength using:


Damage/healing
Duration
Trigger frequency
Number of targets
Aura cost
Cooldown
Conditions
Validation States


Valid:
Configuration is structurally valid.


Experimental:
Custom configuration that has not been sufficiently balanced.


Restricted:
Not allowed in specific competitive modes.


Invalid:
Missing required fields or impossible values.


Provide useful validation messages.


Never trust client-submitted custom card data without server-side validation where a server is available.


---


13. TECHNICAL REQUIREMENTS


Use a modular, data-driven architecture.


Suggested folders:


src/cards/


core/
types/
elements/
attributes/
abilities/
progression/
rendering/
themes/
validation/
src/features/


card-collection/
card-workshop/
card-details/
card-upgrades/
Requirements:


Use reusable React components.
Keep card definitions independent of UI.
Keep visual themes independent of gameplay.
Use type-specific schemas.
Implement runtime validation.
Use stable card IDs.
Support versioned schemas and migration.
Avoid duplicated card logic.
Avoid hardcoded visual properties throughout components.
Ensure existing card data remains compatible.
Keep rendering efficient.
Support mobile and desktop.
Use the existing project's conventions and dependencies wherever practical. Do not introduce unnecessary libraries.


---


14. DESIGN LANGUAGE


Visual direction:


Premium fantasy trading card game.


Characteristics:


Dark fantasy atmosphere.
Detailed illustrated artwork.
Metallic frames.
Element-specific colours.
Ornate but readable borders.
Clear typography.
High contrast.
Minimal clutter.
Premium collectible presentation.
Subtle animations.
Consistent visual hierarchy.
Avoid:


Excessive gradients.
Overcrowded statistics.
Tiny unreadable descriptions.
Unnecessary decorative elements.
Identical layouts for every card type.
Excessive animation that impacts performance.
Use generated or existing artwork as illustration assets. Keep all text and statistics as editable UI elements.


---


15. IMPLEMENTATION ORDER


Implement in the following order:


Phase 1:


Card schemas
Card registry
Six card families
Elements
Rarities
Attribute registry
Validation
Phase 2:


Dynamic renderer
Shared components
Type-specific layouts
Element themes
Rarity frames
Phase 3:


Ability architecture
Trigger system
Condition system
Effects
Status effects
Phase 4:


Card workshop
Live preview
Attribute editor
Ability editor
Artwork editor
Phase 5:


Collection
Player-owned card instances
Leveling
Upgrades
Evolution and fusion foundations
Phase 6:


Balance validation
Compatibility testing
Mobile optimisation
Performance optimisation
Existing game integration
---


16. CRITICAL DEVELOPMENT INSTRUCTIONS


Before modifying anything:


1. Inspect the existing project structure.
2. Identify the existing card data format.
3. Identify existing card rendering components.
4. Identify how existing cards connect to gameplay.
5. Identify existing dependencies and styling conventions.
6. Identify existing persistence mechanisms.


Then prepare an implementation plan.


Do not blindly replace existing components.


Preserve existing gameplay functionality and migrate existing cards into the new architecture where possible.


Do not introduce placeholder functionality that appears to work but is not actually implemented.


Do not fabricate card statistics or assume existing game rules without inspecting the project.


After implementation:


Test every card family.
Test every elemental theme.
Test every rarity.
Test missing optional attributes.
Test ability rendering.
Test card creation and editing.
Test persistence.
Test existing card compatibility.
Test mobile responsiveness.
Check for console errors.
FINAL EXPECTED RESULT


A complete, modular ELEMENT CLASH card ecosystem featuring:


1. Six dynamic card families.
2. Five elemental affinities.
3. Six rarity levels.
4. Type-specific attributes.
5. Reusable ability and status-effect architecture.
6. Dynamic illustrated card designs.
7. Live card workshop.
8. Card collection.
9. Player card customisation.
10. Progression and evolution architecture.
11. Card balancing and validation.
12. Compatibility with existing gameplay.


The result should feel like a polished, premium fantasy collectible card game with RPG-level customisation, not a collection of static cards with different statistics.


Prioritise architecture, usability, visual quality and maintainability over adding excessive features.
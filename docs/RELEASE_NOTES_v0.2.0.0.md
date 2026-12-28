# Atom v0.2.0.0 — M1 Character and Rules Engine

**Build channel:** Development  
**Milestone:** M1  
**Install:** Windows installer produced by the successful main-branch Atom CI workflow.  
**Data compatibility:** The installer upgrades application files and preserves the existing local Atom data directory.

## Included

- Character creation, martial-path training packages, attributes, proficiencies, derived stats, XP progression and level-up health.
- Auditable dice rolls, ability checks, saving throws, weapon attacks, damage and combat history.
- Persistent health, conditions, Short/Long Rest recovery, inventory, equipment and rule history.
- Weapon property, grip, versatile damage, thrown/ranged distance and range validation.
- MUI v9 character/rules workspace.
- Update notifications that distinguish source changes from a successful, validated installer build.

## Update behavior

Atom does not download, install, replace, migrate or restart automatically. Use the update notification to open the successful main-branch CI run, download the `atom-windows-installer` artifact, and run the installer manually. Player saves remain in the separate local data directory.

## M1 acceptance

The final build is not considered locally accepted until the user installs it and confirms that existing saves remain available and the character/rules workflow works on their PC.

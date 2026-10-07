# KDO P43 — Truth Conflict Boundary

## Objective
Prevent the Command Center from selecting a convenient read when fresh authoritative sources disagree.

## Contract
- UNKNOWN or missing observations do not create a conflict.
- Only fresh observations participate in conflict detection.
- Two or more different observed values create an explicit conflict.
- Conflict changes aggregate posture to DEGRADED.
- The frontend does not resolve the conflict or promote one source to authority.
- Backend/KCPG remains authoritative.

## Operational meaning
A conflict is not proof that a backend source is wrong. It is proof that the operator cannot safely treat the aggregate as singular truth until the underlying authority reconciles the disagreement.

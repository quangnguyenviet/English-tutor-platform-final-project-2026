#!/bin/sh
# Đếm số liệu quyển đồ án. Chạy từ thư mục gốc repo tại commit mốc.
R=backend/src/main/java/com/mycompany/englishtutor
M=$R/module; D=backend/src/main/resources/db/migration
echo "commit=$(git rev-parse --short HEAD)"
echo "modules=$(ls -d $M/*/ | wc -l)"
echo "user_repo_modules=$(grep -rl 'import .*module\.user\.repository\.UserRepository' $M | sed "s#$M/##" | cut -d/ -f1 | sort -u | grep -vx user | wc -l)"
echo "controllers=$(find $R -name '*Controller.java' | wc -l)"
echo "endpoints=$(grep -rhE '^\s*@(Get|Post|Put|Patch|Delete)Mapping' $M | wc -l)"
echo "error_codes=$(grep -cE '^\s*[A-Z][A-Z0-9_]+\(' $R/shared/exception/ErrorCode.java)"
echo "migrations=$(ls $D/V*.sql | wc -l)"
echo "tables_v1=$(grep -cE '^CREATE TABLE' $D/V1__*.sql)"
echo "tables_all=$(grep -hE '^CREATE TABLE' $D/V*.sql | wc -l)"
echo "checks_v1=$(grep -o 'CHECK (' $D/V1__*.sql | wc -l)"
echo "partial_unique_v1=$(grep -E '^CREATE UNIQUE INDEX .* WHERE ' $D/V1__*.sql | wc -l)"
echo "audit_modules=$(grep -rl 'import .*module\.audit\.service' $M | sed "s#$M/##" | cut -d/ -f1 | sort -u | grep -vx audit | tr '\n' ' ')"

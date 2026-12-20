# eMondrian runtime for Railway: Purchasing OLAP only, read-only, against the project's Postgres.
FROM emondrian/emondrian:10.0.103

COPY railway/datasources.xml /usr/local/tomcat/webapps/emondrian/WEB-INF/datasources.xml
COPY schema/Purchasing.xml   /usr/local/tomcat/webapps/emondrian/WEB-INF/schema/Purchasing.xml
# Only the committed REST module (/api/v1) and the public licence key. No proprietary jars.
COPY modules/emondrian-rest-0.0.0.121.jar modules/license_public.pem /usr/local/tomcat/webapps/emondrian/modules/
COPY railway/security.properties /etc/emondrian/security/security.properties

# Deny /metrics (JVM internals) to everyone: a constraint with an empty auth-constraint.
RUN sed -i 's#</web-app>#<security-constraint><web-resource-collection><web-resource-name>metrics</web-resource-name><url-pattern>/metrics</url-pattern></web-resource-collection><auth-constraint/></security-constraint></web-app>#' /usr/local/tomcat/webapps/emondrian/WEB-INF/web.xml \
 && grep -c 'auth-constraint' /usr/local/tomcat/webapps/emondrian/WEB-INF/web.xml

ENV TZ=UTC \
    CATALINA_OPTS="-Demondrian.security.file=/etc/emondrian/security/security.properties"

EXPOSE 8080

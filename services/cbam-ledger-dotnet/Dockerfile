# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY CarbonTrace.sln ./
COPY src/CarbonTrace.Core/CarbonTrace.Core.csproj src/CarbonTrace.Core/
COPY src/CarbonTrace.Api/CarbonTrace.Api.csproj src/CarbonTrace.Api/
COPY tests/CarbonTrace.Tests/CarbonTrace.Tests.csproj tests/CarbonTrace.Tests/

RUN dotnet restore CarbonTrace.sln

COPY src/ src/
RUN dotnet publish src/CarbonTrace.Api/CarbonTrace.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
COPY --from=build /app/publish ./
ENTRYPOINT ["dotnet", "CarbonTrace.Api.dll"]

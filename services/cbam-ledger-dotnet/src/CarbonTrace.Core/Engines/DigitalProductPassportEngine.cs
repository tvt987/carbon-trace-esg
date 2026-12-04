using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using CarbonTrace.Core.Models;

namespace CarbonTrace.Core.Engines;

public sealed class DigitalProductPassportEngine(CbamCalculationEngine cbamEngine)
{
    public const string DefaultIssuedAtUtc = "2026-04-15T09:00:00Z";
    public const string IssuerDid = "did:web:registry.carbontrace.eu:cbam-2026";
    public const int QrSize = 25;

    public DigitalProductPassport Issue(DppIssueRequest request)
    {
        var calc = cbamEngine.Calculate(request.Calculation);
        var issuedAt = string.IsNullOrWhiteSpace(request.IssuedAtUtc)
            ? DefaultIssuedAtUtc
            : request.IssuedAtUtc.Trim();

        var leaf0Payload = string.Create(
            CultureInfo.InvariantCulture,
            $"ORIGIN|{calc.CnCode}|{calc.CommodityId}|{calc.OriginCountry}|{calc.Tonnes:F2}");
        var leaf1Payload = string.Create(
            CultureInfo.InvariantCulture,
            $"MRV|{calc.ReportingYear}|{calc.DataReportingMode}|{calc.DirectPerTonne:F4}|{calc.Scope2ElectricityPerTonne:F4}|{request.Calculation.RenewablePpaPct:F1}");
        var leaf2Payload = string.Create(
            CultureInfo.InvariantCulture,
            $"MARITIME|{calc.MaritimeRoute}|{calc.VesselSpeedKnots:F1}|{calc.SeaFreightPerTonne:F4}|{calc.ImoCiiRating}");
        var leaf3Payload = string.Create(
            CultureInfo.InvariantCulture,
            $"CBAM|{calc.EuEtsQuarter}|{calc.EuEtsPriceEur:F2}|{calc.CertificatesOwed:F4}|{calc.TotalCbamTaxEur:F2}");

        var h0 = ComputeSha256Hex(leaf0Payload);
        var h1 = ComputeSha256Hex(leaf1Payload);
        var h2 = ComputeSha256Hex(leaf2Payload);
        var h3 = ComputeSha256Hex(leaf3Payload);

        var branchLeft = ComputeSha256Hex($"{h0}:{h1}");
        var branchRight = ComputeSha256Hex($"{h2}:{h3}");
        var merkleRoot = ComputeSha256Hex($"{branchLeft}:{branchRight}");

        var passportId = $"urn:eu:cbam:dpp:2026:{calc.CnCode}:{merkleRoot[..12].ToUpperInvariant()}";
        var qrPayload = $"{passportId}#sha256={merkleRoot[..16]}";
        var qrMatrix = BuildDeterministicQrMatrix(qrPayload, merkleRoot);

        var provenance = new MerkleProvenance(
            Algorithm: "SHA-256",
            Leaves:
            [
                new MerkleLeaf("01_ORIGIN_MATERIAL", leaf0Payload, h0),
                new MerkleLeaf("02_INSTALLATION_MRV", leaf1Payload, h1),
                new MerkleLeaf("03_MARITIME_CII", leaf2Payload, h2),
                new MerkleLeaf("04_CBAM_SETTLEMENT", leaf3Payload, h3)
            ],
            BranchLeft: branchLeft,
            BranchRight: branchRight,
            MerkleRoot: merkleRoot);

        var xmlPreview = BuildQuarterlyCbamXml(
            passportId,
            issuedAt,
            request.ImporterEori,
            request.InstallationId,
            request.VerifierAccreditationId,
            calc,
            merkleRoot);

        return new DigitalProductPassport(
            Context:
            [
                "https://www.w3.org/2018/credentials/v1",
                "https://ec.europa.eu/cbam/2026/dpp-context.jsonld"
            ],
            Type:
            [
                "VerifiableCredential",
                "EuCbamDigitalProductPassport"
            ],
            Id: passportId,
            Issuer: IssuerDid,
            IssuanceDate: issuedAt,
            ImporterEori: request.ImporterEori,
            InstallationId: request.InstallationId,
            VerifierAccreditationId: request.VerifierAccreditationId,
            Calculation: calc,
            MerkleProvenance: provenance,
            QrMatrix: qrMatrix,
            CbamQuarterlyXmlPreview: xmlPreview);
    }

    public static string ComputeSha256Hex(string input)
    {
        var bytes = Encoding.UTF8.GetBytes(input);
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    public static QrMatrix BuildDeterministicQrMatrix(string payload, string merkleRoot)
    {
        var grid = new bool[QrSize, QrSize];
        var reserved = new bool[QrSize, QrSize];

        void PlaceFinder(int top, int left)
        {
            for (var r = -1; r <= 7; r++)
            {
                for (var c = -1; c <= 7; c++)
                {
                    var rr = top + r;
                    var cc = left + c;
                    if (rr < 0 || rr >= QrSize || cc < 0 || cc >= QrSize)
                    {
                        continue;
                    }

                    reserved[rr, cc] = true;
                    if (r < 0 || r > 6 || c < 0 || c > 6)
                    {
                        grid[rr, cc] = false;
                        continue;
                    }

                    var isOuter = r is 0 or 6 || c is 0 or 6;
                    var isCenter = r is >= 2 and <= 4 && c is >= 2 and <= 4;
                    grid[rr, cc] = isOuter || isCenter;
                }
            }
        }

        // Three canonical QR finder patterns (top-left, top-right, bottom-left)
        PlaceFinder(0, 0);
        PlaceFinder(0, QrSize - 7);
        PlaceFinder(QrSize - 7, 0);

        // Version 2 alignment pattern centered at (18, 18) -> 5x5 block from 16..20
        for (var r = 16; r <= 20; r++)
        {
            for (var c = 16; c <= 20; c++)
            {
                reserved[r, c] = true;
                var isEdge = r is 16 or 20 || c is 16 or 20;
                var isDot = r == 18 && c == 18;
                grid[r, c] = isEdge || isDot;
            }
        }

        // Timing patterns on row 6 and col 6
        for (var i = 8; i < QrSize - 8; i++)
        {
            reserved[6, i] = true;
            grid[6, i] = i % 2 == 0;
            reserved[i, 6] = true;
            grid[i, 6] = i % 2 == 0;
        }

        // Deterministic bit stream seeded by SHA-256 of payload + merkleRoot
        var bitStream = new List<bool>(QrSize * QrSize);
        for (var block = 0; block < 4; block++)
        {
            var hex = ComputeSha256Hex($"{payload}|{merkleRoot}|QRB{block}");
            foreach (var ch in hex)
            {
                var nibble = ch >= 'a' ? (ch - 'a' + 10) : (ch - '0');
                bitStream.Add((nibble & 8) != 0);
                bitStream.Add((nibble & 4) != 0);
                bitStream.Add((nibble & 2) != 0);
                bitStream.Add((nibble & 1) != 0);
            }
        }

        var bitIdx = 0;
        for (var r = 0; r < QrSize; r++)
        {
            for (var c = 0; c < QrSize; c++)
            {
                if (reserved[r, c])
                {
                    continue;
                }

                var rawBit = bitStream[bitIdx % bitStream.Count];
                // Apply deterministic mask pattern (r + c) % 2 == 0
                grid[r, c] = ((r + c) % 2 == 0) ? !rawBit : rawBit;
                bitIdx++;
            }
        }

        var rows = new List<string>(QrSize);
        var sb = new StringBuilder(QrSize);
        for (var r = 0; r < QrSize; r++)
        {
            sb.Clear();
            for (var c = 0; c < QrSize; c++)
            {
                sb.Append(grid[r, c] ? '1' : '0');
            }

            rows.Add(sb.ToString());
        }

        return new QrMatrix(QrSize, payload, rows);
    }

    private static string BuildQuarterlyCbamXml(
        string passportId,
        string issuedAt,
        string importerEori,
        string installationId,
        string verifierAccreditationId,
        CbamCalculationResult calc,
        string merkleRoot)
    {
        return string.Create(
            CultureInfo.InvariantCulture,
            $"""
            <?xml version="1.0" encoding="UTF-8"?>
            <CBAMDefinitiveDeclaration xmlns="urn:eu:ec:taxud:cbam:2026:v1">
              <Header>
                <PassportURN>{passportId}</PassportURN>
                <IssuanceTimestampUTC>{issuedAt}</IssuanceTimestampUTC>
                <ReportingYear>{calc.ReportingYear}</ReportingYear>
                <EuEtsReferenceQuarter>{calc.EuEtsQuarter}</EuEtsReferenceQuarter>
                <AuthorizedDeclarantEORI>{importerEori}</AuthorizedDeclarantEORI>
                <AccreditedVerifierID>{verifierAccreditationId}</AccreditedVerifierID>
              </Header>
              <ImportedGood>
                <CNCode>{calc.CnCode}</CNCode>
                <Sector>{calc.Sector}</Sector>
                <InstallationID>{installationId}</InstallationID>
                <NetMassTonnes>{calc.Tonnes:F2}</NetMassTonnes>
                <ReportingMethodology>{calc.DataReportingMode.ToUpperInvariant()}</ReportingMethodology>
                <DefaultMarkupFactor>{calc.DefaultMarkupFactor:F4}</DefaultMarkupFactor>
              </ImportedGood>
              <EmbeddedEmissions>
                <DirectSpecificTCO2ePerTonne>{calc.DirectPerTonne:F4}</DirectSpecificTCO2ePerTonne>
                <ApplicableIndirectTCO2ePerTonne>{calc.ApplicableIndirectPerTonne:F4}</ApplicableIndirectTCO2ePerTonne>
                <FreeAllocationRetentionFactor>{calc.FreeAllocationRetentionFactor:F4}</FreeAllocationRetentionFactor>
                <CertificatesToSurrender>{calc.CertificatesOwed:F4}</CertificatesToSurrender>
                <EuEtsPriceEUR>{calc.EuEtsPriceEur:F2}</EuEtsPriceEUR>
                <TotalCbamLiabilityEUR>{calc.TotalCbamTaxEur:F2}</TotalCbamLiabilityEUR>
              </EmbeddedEmissions>
              <CryptographicSeal algorithm="SHA-256-MERKLE">{merkleRoot}</CryptographicSeal>
            </CBAMDefinitiveDeclaration>
            """);
    }
}
